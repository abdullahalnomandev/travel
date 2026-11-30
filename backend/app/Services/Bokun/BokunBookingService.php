<?php

namespace App\Services\Bokun;

use App\Support\CheckoutCurrency;
use App\Support\TourProductDiscount;
use App\Models\Order;
use App\Models\Tour;
use App\Models\TourOption;
use App\Models\BokunAccount;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class BokunBookingService
{
    public function __construct(
        private readonly BokunAvailabilityService $availability,
    ) {}

    private const HIDDEN_QUESTION_IDS = [
        'firstName',
        'lastName',
        'email',
        'phoneNumber',
        'phone',
        'language',
        'subscribeToMailingList',
    ];

    public function skipsRemoteBooking(): bool
    {
        return (bool) config('services.bokun.skip_booking');
    }

    public function questionsForCheckout(Tour $tour, TourOption $option, array $input): array
    {
        $context = $this->checkoutContext($tour, $option, $input);

        return $this->presentQuestionGroups($context['options']['questions'] ?? []);
    }

    public function reserve(Tour $tour, TourOption $option, array $input): array
    {
        if ($this->skipsRemoteBooking()) {
            throw new BokunException('Bókun reservation is disabled in the local environment.');
        }

        $context = $this->checkoutContext($tour, $option, $input);
        $client = $context['client'];
        $options = $context['options'];
        $checkoutOption = $this->pickCheckoutOption($options);

        $submit = $client->submitCheckout([
            'checkoutOption' => $checkoutOption,
            'paymentMethod' => 'RESERVE_FOR_EXTERNAL_PAYMENT',
            'source' => 'DIRECT_REQUEST',
            'directBooking' => $this->applyCheckoutAnswers(
                $this->bookingRequest(
                    $tour,
                    $option,
                    $input,
                    $context['pricedPassengers'],
                    $context['rateId'],
                    $context['startTime'],
                    withContact: true,
                    transfers: $context['transfers'],
                ),
                $options,
                $input,
            ),
            'sendNotificationToMainContact' => false,
        ]);

        $booking = $submit['booking'] ?? [];
        $confirmationCode = $booking['confirmationCode']
            ?? $booking['bookingConfirmationCode']
            ?? $submit['confirmationCode']
            ?? null;

        if (! $confirmationCode) {
            throw new BokunException('Bókun reserved the booking but did not return a confirmation code.');
        }

        $siteCurrency = strtoupper($tour->currency ?: $context['currency']);
        $bokunCurrency = BokunBookingAmount::bookingCurrency($submit) ?? $siteCurrency;
        $bokunTotalCents = BokunBookingAmount::unpaidCents($submit, $bokunCurrency);

        if ($bokunTotalCents === null) {
            try {
                $remoteBooking = $client->getBooking((string) $confirmationCode);
                $bokunCurrency = BokunBookingAmount::bookingCurrency($remoteBooking) ?? $bokunCurrency;
                $bokunTotalCents = BokunBookingAmount::unpaidCents($remoteBooking, $bokunCurrency);
            } catch (BokunException $e) {
                Log::warning('Bókun reserve: could not read unpaid amount from booking', [
                    'confirmation_code' => $confirmationCode,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $listSubtotalCents = (int) $context['subtotal'];
        $siteListSubtotalCents = (int) ($context['site_list_subtotal'] ?? $listSubtotalCents);
        $expectedSiteSaleCents = TourProductDiscount::applyToTour($tour, $siteListSubtotalCents);

        if (TourProductDiscount::isActive($tour)) {
            $synced = $this->syncProductDiscountOnBokunBooking(
                $client,
                $submit,
                $tour,
                $siteListSubtotalCents,
                $bokunCurrency,
                (string) $confirmationCode,
            );

            if ($synced !== null) {
                $bokunTotalCents = $synced;
            }
        }

        if ($bokunTotalCents !== null && TourProductDiscount::isActive($tour)) {
            Log::info('Bókun reserve total after product discount (supplier currency)', [
                'confirmation_code' => $confirmationCode,
                'bokun_currency' => $bokunCurrency,
                'bokun_amount_minor' => $bokunTotalCents,
                'site_checkout_currency' => $siteCurrency,
                'site_list_minor' => $siteListSubtotalCents,
                'site_sale_minor' => $expectedSiteSaleCents,
                'bokun_live_list_minor' => $listSubtotalCents,
            ]);
        }

        $this->forgetAvailabilityCache($tour, $context['date']);

        return [
            'confirmation_code' => (string) $confirmationCode,
            'booking_id' => $booking['id'] ?? $booking['bookingId'] ?? null,
            'bokun_total_cents' => $bokunTotalCents,
            'bokun_currency' => $bokunCurrency,
            'start_time_id' => $context['startTimeId'] ?: ($context['slot']['start_time_id'] ?? null),
            'start_time' => $context['slot']['start_time'] ?? $input['tour_time'] ?? null,
            'rate_id' => $context['rateId'],
            'adult_cents' => $context['adult_cents'],
            'child_cents' => $context['child_cents'],
            'passengers' => $context['pricedPassengers'],
            'subtotal_cents' => $context['subtotal'],
            'site_list_subtotal_cents' => $context['site_list_subtotal'] ?? $context['subtotal'],
            'currency' => $siteCurrency,
            'answers' => $this->answerTranscript($context['options'], $input),
            'pickup_place_id' => $context['transfers']['pickupPlaceId'] ?? null,
            'dropoff_place_id' => $context['transfers']['dropoffPlaceId'] ?? null,
        ];
    }

    /**
     * Builds a labelled record of the checkout questions the customer answered.
     *
     * The question definitions come from Bókun rather than the request, so the
     * stored labels cannot be spoofed by the client — only the answer values
     * are taken from the submitted payload, keyed exactly as the checkout form
     * sent them.
     *
     * @return list<array{key:string,question_id:string,label:string,group:string,passenger_index:?int,value:string,display_value:string}>
     */
    public function answerTranscript(array $optionsResponse, array $input): array
    {
        $groups = $this->presentQuestionGroups($optionsResponse['questions'] ?? []);
        $submitted = is_array($input['bokun_answers'] ?? null) ? $input['bokun_answers'] : [];
        $rows = [];

        $collect = function (array $questions, string $group, ?int $passengerIndex = null) use (&$rows, $submitted): void {
            foreach ($questions as $question) {
                $key = (string) ($question['key'] ?? '');
                if ($key === '' || ! array_key_exists($key, $submitted)) {
                    continue;
                }

                $raw = $submitted[$key];
                if (is_array($raw)) {
                    $raw = $raw[0] ?? null;
                }

                if ($raw === null || $raw === '' || $raw === []) {
                    continue;
                }

                $value = is_bool($raw) ? ($raw ? 'true' : 'false') : (string) $raw;

                $rows[] = [
                    'key' => $key,
                    'question_id' => (string) ($question['id'] ?? $key),
                    'label' => (string) ($question['label'] ?? $key),
                    'group' => $group,
                    'passenger_index' => $passengerIndex,
                    'value' => $value,
                    'display_value' => $this->displayAnswer($question, $value),
                ];
            }
        };

        $collect($groups['extra_contact'] ?? [], 'contact');
        $collect($groups['booking'] ?? [], 'booking');
        $collect($groups['pickup'] ?? [], 'pickup');
        $collect($groups['dropoff'] ?? [], 'dropoff');

        foreach ($groups['passengers'] ?? [] as $passenger) {
            $index = (int) ($passenger['index'] ?? 0);
            $collect($passenger['details'] ?? [], 'passenger', $index);
            $collect($passenger['questions'] ?? [], 'passenger', $index);
        }

        return $rows;
    }

    /** Human-readable form of an answer: option labels and Yes/No, not raw codes. */
    private function displayAnswer(array $question, string $value): string
    {
        $type = strtoupper((string) ($question['data_type'] ?? ''));

        if (in_array($type, ['BOOLEAN', 'CHECKBOX', 'CHECKBOX_TOGGLE'], true)) {
            return $value === 'true' ? 'Yes' : 'No';
        }

        foreach ($question['options'] ?? [] as $option) {
            if (isset($option['value']) && (string) $option['value'] === $value) {
                return (string) ($option['label'] ?? $value);
            }
        }

        return $value;
    }

    public function confirm(Order $order): void
    {
        if ($this->skipsRemoteBooking()) {
            return;
        }

        if (! $order->bokun_confirmation_code || $order->bokun_status === Order::BOKUN_CONFIRMED) {
            return;
        }

        $order->loadMissing('tour');
        $tour = $order->tour;

        if (! $tour?->isFromBokun()) {
            return;
        }

        $client = $this->clientForTour($tour);
        $payment = $this->resolveBokunPayment($order, $client);

        $client->confirmReserved($order->bokun_confirmation_code, [
            'amount' => BokunMoney::fromCents($payment['cents'], $payment['currency']),
            'currency' => $payment['currency'],
            'transactionDetails' => [
                'transactionDate' => now()->format('Y-m-d H:i:s'),
                'transactionId' => $order->payment?->stripe_payment_intent_id
                    ?: $order->payment?->stripe_session_id
                    ?: $order->order_number,
                'comment' => sprintf(
                    'Nordova checkout %s — customer paid %s %s',
                    $order->order_number,
                    number_format($order->total_amount / 100, 2, '.', ''),
                    strtoupper((string) $order->currency),
                ),
            ],
        ]);

        $order->update([
            'bokun_status' => Order::BOKUN_CONFIRMED,
            'bokun_confirmed_at' => now(),
            'bokun_total_amount' => $payment['cents'],
            'bokun_currency' => $payment['currency'],
        ]);
    }

    public function abort(Order $order): void
    {
        if ($this->skipsRemoteBooking()) {
            return;
        }

        if (! $order->bokun_confirmation_code) {
            return;
        }

        if (in_array($order->bokun_status, [Order::BOKUN_CONFIRMED, Order::BOKUN_ABORTED], true)) {
            return;
        }

        $order->loadMissing('tour');
        $tour = $order->tour;

        if (! $tour?->isFromBokun()) {
            return;
        }

        try {
            $client = $this->clientForTour($tour);
            $client->abortReserved($order->bokun_confirmation_code);
        } catch (BokunException $e) {
            Log::warning('Failed to abort Bókun reservation', [
                'order' => $order->order_number,
                'error' => $e->getMessage(),
            ]);
        }

        $order->update([
            'bokun_status' => Order::BOKUN_ABORTED,
        ]);
    }

    private function checkoutContext(Tour $tour, TourOption $option, array $input): array
    {
        if (! $tour->isFromBokun()) {
            throw new BokunException('This tour is not linked to Bókun.');
        }

        if (($tour->bokun_capacity_type ?? '') === 'ON_REQUEST') {
            throw new BokunException('On-request Bókun products are not supported yet.');
        }

        if (! BokunAccount::hasApiAccessForTour($tour)) {
            throw new BokunException('Bókun is not connected.');
        }

        $client = $this->clientForTour($tour);

        $date = $input['tour_date'];
        $passengers = $tour->resolvePassengerSelections($input);
        $guests = (int) $tour->passengerCounts($passengers)['guest_count'];
        $startTimeId = isset($input['bokun_start_time_id']) ? (int) $input['bokun_start_time_id'] : null;

        if ($guests < 1) {
            throw new BokunException('At least one guest is required.');
        }

        $minGuests = $option->minGuests();
        if ($guests < $minGuests) {
            throw new BokunException(
                $minGuests === 1
                    ? 'At least one guest is required.'
                    : 'This option requires at least '.$minGuests.' guests.'
            );
        }

        $maxGuests = $tour->maxBookingQuantity($option);
        if ($guests > $maxGuests) {
            throw new BokunException('This option allows a maximum of '.$maxGuests.' per booking.');
        }

        $availability = $this->availability->forTour($tour, $date, $date);
        $allowedStartTimes = array_map('intval', $option->bokun_start_time_ids ?? []);
        $rateIdForTime = (int) ($option->bokun_rate_id ?? 0);

        if (! $startTimeId && ! empty($input['tour_time'])) {
            $startTimeId = $this->availability->resolveStartTimeIdFromClockTime(
                $availability,
                $date,
                (string) $input['tour_time'],
                $allowedStartTimes,
                $rateIdForTime > 0 ? $rateIdForTime : null,
            );
        }

        if (($tour->bokun_booking_type ?? '') === 'DATE_AND_TIME' && ! $startTimeId) {
            throw new BokunException('A start time is required for this experience.');
        }

        $startTimeId = $this->availability->resolveStartTimeIdForOption(
            $availability,
            $date,
            $startTimeId,
            $allowedStartTimes,
        );
        $slot = $this->availability->findSlot($availability, $date, $startTimeId, $guests);
        $rateId = (int) ($option->bokun_rate_id ?: $slot['default_rate_id']);
        $prices = $slot['prices'][$rateId] ?? $slot['prices'][(string) $rateId] ?? null;

        if (! $prices) {
            $prices = [
                'adult_cents' => (int) ($tour->adult_price ?? $option->price),
                'child_cents' => (int) ($tour->child_price ?? $tour->adult_price ?? $option->price),
                'by_id' => [],
            ];
        }

        $passengers = $this->alignPassengersForRate($tour, $option, $passengers, $prices);
        $pricedPassengers = $this->pricePassengers($tour, $option, $passengers, $prices);
        $adultCents = (int) $prices['adult_cents'];
        $childCents = (int) $prices['child_cents'];
        $subtotal = collect($pricedPassengers)->sum(function (array $row) use ($tour) {
            $guestQty = (int) ($row['quantity'] ?? 0);

            return (int) $row['price_cents'] * $tour->billingQuantityForPassengerRow($row, $guestQty);
        });
        $liveById = $this->liveCategoryCentsFromPrices($prices);
        $siteListSubtotal = $tour->subtotalCentsForPassengers($passengers, $option, $liveById);
        $startTime = $startTimeId ?: ($slot['start_time_id'] ?? null);
        $transfers = $this->resolveTransfers($tour, $rateId, $input);
        $bookingRequest = $this->bookingRequest($tour, $option, $input, $pricedPassengers, $rateId, $startTime, transfers: $transfers);

        return [
            'client' => $client,
            'currency' => CheckoutCurrency::code(),
            'date' => $date,
            'pricedPassengers' => $pricedPassengers,
            'adult_cents' => $adultCents,
            'child_cents' => $childCents,
            'subtotal' => $subtotal,
            'site_list_subtotal' => $siteListSubtotal,
            'rateId' => $rateId,
            'startTime' => $startTime,
            'startTimeId' => $startTimeId,
            'slot' => $slot,
            'transfers' => $transfers,
            'bookingRequest' => $bookingRequest,
            'options' => $client->checkoutOptions($bookingRequest),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $passengers
     * @param  array<string, mixed>  $prices
     * @return array<int, array<string, mixed>>
     */
    private function alignPassengersForRate(Tour $tour, TourOption $option, array $passengers, array $prices): array
    {
        $allowed = collect($option->bokun_pricing_category_ids ?? [])
            ->map(fn ($id) => (int) $id)
            ->filter(fn ($id) => $id > 0)
            ->values()
            ->all();

        if ($allowed === []) {
            return $passengers;
        }

        $totalQty = (int) collect($passengers)->sum(fn ($row) => (int) ($row['quantity'] ?? 0));
        if ($totalQty < 1) {
            return $passengers;
        }

        $byId = $prices['by_id'] ?? [];
        $categoryId = null;

        foreach ($allowed as $allowedId) {
            if (isset($byId[$allowedId]) || isset($byId[(string) $allowedId])) {
                $categoryId = $allowedId;
                break;
            }
        }

        $categoryId ??= $allowed[0];
        $categories = collect($tour->publicPricingCategories())->keyBy(fn ($category) => (string) $category['id']);
        $category = $categories->get((string) $categoryId) ?? $categories->get($categoryId) ?? [];

        return [[
            'id' => $categoryId,
            'title' => $category['title'] ?? 'Guest',
            'ticketCategory' => $category['ticketCategory'] ?? null,
            'quantity' => $totalQty,
            'occupancy' => (int) ($category['occupancy'] ?? 1),
        ]];
    }

    private function bookingRequest(
        Tour $tour,
        TourOption $option,
        array $input,
        array $pricedPassengers,
        int $rateId,
        ?int $startTimeId,
        bool $withContact = false,
        array $transfers = [],
    ): array {
        $passengers = [];
        foreach ($pricedPassengers as $row) {
            $categoryId = (int) $row['id'];
            if ($categoryId < 1) {
                throw new BokunException('This Bókun experience is missing pricing categories. Please re-sync the tour.');
            }

            for ($i = 0; $i < (int) $row['quantity']; $i++) {
                $passengers[] = ['pricingCategoryId' => $categoryId];
            }
        }

        if ($passengers === []) {
            throw new BokunException('At least one guest is required.');
        }

        $activityBooking = [
            'activityId' => (int) $tour->bokun_id,
            'rateId' => $rateId,
            'date' => \Carbon\Carbon::parse($input['tour_date'])->toDateString(),
            'passengers' => $passengers,
        ];

        if ($startTimeId && ($tour->bokun_booking_type ?? '') !== 'PASS') {
            $activityBooking['startTimeId'] = $startTimeId;
        }

        if (! empty($transfers['pickupPlaceId'])) {
            $activityBooking['pickup'] = true;
            $activityBooking['pickupPlaceId'] = (int) $transfers['pickupPlaceId'];
        }

        if (! empty($transfers['dropoffPlaceId'])) {
            $activityBooking['dropoff'] = true;
            $activityBooking['dropoffPlaceId'] = (int) $transfers['dropoffPlaceId'];
        }

        if (! empty($input['notes'])) {
            $activityBooking['note'] = Str::limit((string) $input['notes'], 500);
        }

        $request = array_filter([
            'externalBookingReference' => $input['order_number'] ?? null,
            'externalBookingEntityName' => config('app.name', 'Best In Rome Tour'),
            'activityBookings' => [$activityBooking],
        ], fn ($value) => $value !== null && $value !== '');

        if ($withContact) {
            $request['mainContactDetails'] = $this->contactAnswers($input);
        }

        return $request;
    }

    private function resolveTransfers(Tour $tour, int $rateId, array $input): array
    {
        $meta = $this->availability->transfersForTour($tour);
        $rateMeta = $meta['pickup']['by_rate'][(string) $rateId] ?? [];
        $pickupType = strtoupper((string) ($rateMeta['pickup'] ?? ''));
        $dropoffType = strtoupper((string) ($rateMeta['dropoff'] ?? ''));

        $pickupId = isset($input['bokun_pickup_place_id']) ? (int) $input['bokun_pickup_place_id'] : 0;
        $dropoffId = isset($input['bokun_dropoff_place_id']) ? (int) $input['bokun_dropoff_place_id'] : 0;

        $pickupPlaces = $meta['pickup']['places'] ?? [];
        $dropoffPlaces = $meta['dropoff']['places'] ?? [];

        if (
            $pickupId < 1
            && $pickupPlaces !== []
            && $this->pickupSelectionRequiresPlace($pickupType)
        ) {
            throw new BokunException('Please choose a pickup location for this experience.');
        }

        if ($dropoffId < 1 && $this->dropoffSelectionRequiresPlace($dropoffType)) {
            $dropoffId = $pickupId;
        }

        if (
            $dropoffId < 1
            && $dropoffPlaces !== []
            && $this->dropoffSelectionRequiresPlace($dropoffType)
        ) {
            throw new BokunException('Please choose a drop-off location for this experience.');
        }

        return array_filter([
            'pickupPlaceId' => $pickupId ?: null,
            'dropoffPlaceId' => $dropoffId ?: null,
        ]);
    }

    /**
     * True when the shopper must pick a Bókun pickup place we can list in the UI.
     */
    public function requiresCustomerPickupPlace(Tour $tour, TourOption $option): bool
    {
        if (! $tour->isFromBokun()) {
            return false;
        }

        $rateId = (int) ($option->bokun_rate_id ?? 0);

        return $rateId > 0 && $this->rateRequiresSelectablePickupPlace($tour, $rateId);
    }

    public function requiresCustomerDropoffPlace(Tour $tour, TourOption $option): bool
    {
        if (! $tour->isFromBokun()) {
            return false;
        }

        $rateId = (int) ($option->bokun_rate_id ?? 0);
        if ($rateId < 1) {
            return false;
        }

        $meta = $this->availability->transfersForTour($tour);
        $rateMeta = $meta['pickup']['by_rate'][(string) $rateId] ?? [];
        $dropoffType = strtoupper((string) ($rateMeta['dropoff'] ?? ''));
        $dropoffPlaces = $meta['dropoff']['places'] ?? [];

        return $dropoffPlaces !== []
            && $this->dropoffSelectionRequiresPlace($dropoffType);
    }

    public function rateRequiresSelectablePickupPlace(Tour $tour, int $rateId): bool
    {
        $meta = $this->availability->transfersForTour($tour);
        $rateMeta = $meta['pickup']['by_rate'][(string) $rateId] ?? [];
        $pickupType = strtoupper((string) ($rateMeta['pickup'] ?? ''));
        $pickupPlaces = $meta['pickup']['places'] ?? [];

        return $pickupPlaces !== []
            && $this->pickupSelectionRequiresPlace($pickupType);
    }

    public function isMissingPickupPlaceError(BokunException $e): bool
    {
        $msg = strtolower($e->getMessage());
        $body = strtolower((string) json_encode($e->body ?? []));

        return str_contains($msg, 'pickupplaceid')
            || str_contains($msg, 'pick up place')
            || str_contains($msg, 'pickup place')
            || str_contains($body, 'pickupplaceid');
    }

    public function isMissingDropoffPlaceError(BokunException $e): bool
    {
        $msg = strtolower($e->getMessage());
        $body = strtolower((string) json_encode($e->body ?? []));

        return str_contains($msg, 'dropoffplaceid')
            || str_contains($msg, 'drop off place')
            || str_contains($msg, 'drop-off place')
            || str_contains($body, 'dropoffplaceid');
    }

    private function pickupSelectionRequiresPlace(string $type): bool
    {
        return in_array($type, ['PRESELECTED', 'PICKUP', 'PICK_UP'], true);
    }

    private function dropoffSelectionRequiresPlace(string $type): bool
    {
        return in_array($type, ['PRESELECTED', 'DROPOFF', 'DROP_OFF'], true);
    }

    private function applyCheckoutAnswers(array $bookingRequest, array $optionsResponse, array $input): array
    {
        $questions = $optionsResponse['questions'] ?? [];
        $missing = [];

        $mainContactQuestions = $questions['mainContactDetails'] ?? [];
        if (is_array($mainContactQuestions) && $mainContactQuestions !== []) {
            $missing = [...$missing, ...$this->missingRequiredLabels($mainContactQuestions, $input)];
            $bookingRequest['mainContactDetails'] = $this->answersFromQuestions($mainContactQuestions, $input);
        }

        $activityQuestionSets = $questions['activityBookings'] ?? [];

        foreach ($bookingRequest['activityBookings'] ?? [] as $index => $activityBooking) {
            $activityQuestions = $activityQuestionSets[$index] ?? $activityQuestionSets[0] ?? [];

            $bookingQuestionList = $this->questionList($activityQuestions, 'questions');
            $missing = [...$missing, ...$this->missingRequiredLabels($bookingQuestionList, $input)];
            $bookingAnswers = $this->answersFromQuestions($bookingQuestionList, $input);
            if ($bookingAnswers !== []) {
                $activityBooking['answers'] = $bookingAnswers;
            }

            $pickupQuestionList = $this->questionList($activityQuestions, 'pickupQuestions', 'pickupAnswers');
            $missing = [...$missing, ...$this->missingRequiredLabels($pickupQuestionList, $input)];
            $pickupAnswers = $this->answersFromQuestions($pickupQuestionList, $input);
            if ($pickupAnswers !== []) {
                $activityBooking['pickupAnswers'] = $pickupAnswers;
            }

            $dropoffQuestionList = $this->questionList($activityQuestions, 'dropoffQuestions', 'dropoffAnswers');
            $missing = [...$missing, ...$this->missingRequiredLabels($dropoffQuestionList, $input)];
            $dropoffAnswers = $this->answersFromQuestions($dropoffQuestionList, $input);
            if ($dropoffAnswers !== []) {
                $activityBooking['dropoffAnswers'] = $dropoffAnswers;
            }

            $passengerQuestionSets = $activityQuestions['passengers'] ?? [];

            foreach ($activityBooking['passengers'] ?? [] as $passengerIndex => $passenger) {
                $passengerQuestions = $passengerQuestionSets[$passengerIndex] ?? $passengerQuestionSets[0] ?? [];
                $detailQuestions = $this->questionList($passengerQuestions, 'passengerDetails', 'details');
                $extraQuestions = $this->questionList($passengerQuestions, 'questions');
                $missing = [
                    ...$missing,
                    ...$this->missingRequiredLabels($detailQuestions, $input, $passengerIndex),
                    ...$this->missingRequiredLabels($extraQuestions, $input, $passengerIndex),
                ];

                $passengerDetails = $this->answersFromQuestions($detailQuestions, $input, $passengerIndex);
                if ($passengerDetails !== []) {
                    $passenger['passengerDetails'] = $passengerDetails;
                }

                $passengerAnswers = $this->answersFromQuestions($extraQuestions, $input, $passengerIndex);
                if ($passengerAnswers !== []) {
                    $passenger['answers'] = $passengerAnswers;
                }

                $activityBooking['passengers'][$passengerIndex] = $passenger;
            }

            $bookingRequest['activityBookings'][$index] = $activityBooking;
        }

        if ($missing !== []) {
            throw new BokunException('Please answer: '.implode(', ', array_values(array_unique($missing))).'.');
        }

        return $bookingRequest;
    }

    private function contactAnswers(array $input): array
    {
        return $this->answersFromQuestions([
            ['questionId' => 'firstName', 'required' => true, 'dataType' => 'SHORT_TEXT'],
            ['questionId' => 'lastName', 'required' => true, 'dataType' => 'SHORT_TEXT'],
            ['questionId' => 'email', 'required' => true, 'dataType' => 'SHORT_TEXT'],
            ['questionId' => 'phoneNumber', 'required' => false, 'dataType' => 'SHORT_TEXT'],
        ], $input);
    }

    private function questionList(array $set, string ...$keys): array
    {
        foreach ($keys as $key) {
            if (! empty($set[$key]) && is_array($set[$key])) {
                return $set[$key];
            }
        }

        return [];
    }

    private function missingRequiredLabels(array $questions, array $input, int $passengerIndex = 0): array
    {
        $missing = [];

        foreach ($questions as $question) {
            if (! is_array($question) || empty($question['required'])) {
                continue;
            }

            $value = $this->valueForQuestion($question, $input, $passengerIndex);
            if ($value !== null && $value !== '') {
                continue;
            }

            $missing[] = (string) ($question['label'] ?? $question['questionId'] ?? 'a required field');
        }

        return $missing;
    }

    private function presentQuestionGroups(array $questions): array
    {
        $activity = $questions['activityBookings'][0] ?? [];
        $passengers = [];

        foreach ($activity['passengers'] ?? [] as $index => $passengerQuestions) {
            if (! is_array($passengerQuestions)) {
                continue;
            }

            $details = $this->presentQuestionList(
                $this->questionList($passengerQuestions, 'passengerDetails', 'details'),
                'passenger.'.$index,
            );
            $extra = $this->presentQuestionList(
                $this->questionList($passengerQuestions, 'questions'),
                'passenger.'.$index,
            );

            if ($details === [] && $extra === []) {
                continue;
            }

            $passengers[] = [
                'index' => $index,
                'label' => 'Guest '.($index + 1),
                'details' => $details,
                'questions' => $extra,
            ];
        }

        return [
            'extra_contact' => $this->presentQuestionList($questions['mainContactDetails'] ?? []),
            'booking' => $this->presentQuestionList($this->questionList($activity, 'questions')),
            'pickup' => $this->presentQuestionList($this->questionList($activity, 'pickupQuestions', 'pickupAnswers')),
            'dropoff' => $this->presentQuestionList($this->questionList($activity, 'dropoffQuestions', 'dropoffAnswers')),
            'passengers' => $passengers,
        ];
    }

    private function presentQuestionList(array $questions, string $keyPrefix = ''): array
    {
        $presented = [];

        foreach ($questions as $question) {
            if (! is_array($question)) {
                continue;
            }

            $item = $this->presentQuestion($question, $keyPrefix);
            if ($item === null) {
                continue;
            }

            $presented[] = $item;
        }

        return $presented;
    }

    private function presentQuestion(array $question, string $keyPrefix = ''): ?array
    {
        $id = (string) ($question['questionId'] ?? $question['id'] ?? '');
        if ($id === '' || in_array($id, self::HIDDEN_QUESTION_IDS, true)) {
            return null;
        }

        $options = [];
        foreach ($question['answerOptions'] ?? [] as $option) {
            if (! is_array($option)) {
                continue;
            }

            $value = $option['value'] ?? $option['id'] ?? null;
            if ($value === null || $value === '') {
                continue;
            }

            $options[] = [
                'label' => (string) ($option['label'] ?? $value),
                'value' => (string) $value,
            ];
        }

        return [
            'id' => $id,
            'key' => $keyPrefix === '' ? $id : $keyPrefix.'.'.$id,
            'label' => (string) ($question['label'] ?? $id),
            'help' => filled($question['help'] ?? null) ? (string) $question['help'] : null,
            'placeholder' => filled($question['placeholder'] ?? null) ? (string) $question['placeholder'] : null,
            'required' => (bool) ($question['required'] ?? false),
            'data_type' => strtoupper((string) ($question['dataType'] ?? 'SHORT_TEXT')),
            'data_format' => $question['dataFormat'] ?? null,
            'select_from_options' => (bool) ($question['selectFromOptions'] ?? false) || $options !== [],
            'select_multiple' => (bool) ($question['selectMultiple'] ?? false),
            'options' => $options,
        ];
    }

    private function answersFromQuestions(array $questions, array $input, int $passengerIndex = 0): array
    {
        $answers = [];

        foreach ($questions as $question) {
            $questionId = (string) ($question['questionId'] ?? $question['id'] ?? '');
            if (! is_array($question) || $questionId === '') {
                continue;
            }

            $value = $this->valueForQuestion($question, $input, $passengerIndex);

            if ($value === null || $value === '') {
                continue;
            }

            $answers[] = [
                'questionId' => $questionId,
                'values' => [$value],
            ];
        }

        return $answers;
    }

    private function valueForQuestion(array $question, array $input, int $passengerIndex = 0): ?string
    {
        $id = (string) ($question['questionId'] ?? $question['id'] ?? '');
        $type = strtoupper((string) ($question['dataType'] ?? ''));
        $parts = $this->splitCustomerName($input);
        $fromAnswers = $this->submittedAnswer($input, $id, $passengerIndex);

        if ($fromAnswers !== null && $fromAnswers !== '') {
            return $this->normalizePhoneAnswer($question, $id, $fromAnswers);
        }

        $fromCustomer = match ($id) {
            'firstName' => $parts[0],
            'lastName' => $parts[1],
            'email' => (string) ($input['customer_email'] ?? ''),
            'phoneNumber', 'phone' => $this->normalizePhoneForBokun((string) ($input['customer_phone'] ?? '')),
            'language' => 'en',
            'subscribeToMailingList' => 'false',
            default => null,
        };

        if ($fromCustomer !== null && $fromCustomer !== '') {
            return $this->normalizePhoneAnswer($question, $id, $fromCustomer);
        }

        if (isset($question['defaultValue']) && $question['defaultValue'] !== '' && $question['defaultValue'] !== null) {
            return is_bool($question['defaultValue'])
                ? ($question['defaultValue'] ? 'true' : 'false')
                : (string) $question['defaultValue'];
        }

        $options = $question['answerOptions'] ?? [];
        if ($id === 'language' && is_array($options) && $options !== []) {
            $matched = $this->matchingOptionValue($options, ['en', 'EN']);
            if ($matched !== null) {
                return $matched;
            }
        }

        if (empty($question['required'])) {
            return null;
        }

        return match ($type) {
            'BOOLEAN', 'CHECKBOX', 'CHECKBOX_TOGGLE' => 'false',
            default => null,
        };
    }

    private function submittedAnswer(array $input, string $id, int $passengerIndex = 0): ?string
    {
        $answers = $input['bokun_answers'] ?? [];
        if (! is_array($answers)) {
            return null;
        }

        foreach (['passenger.'.$passengerIndex.'.'.$id, $id] as $key) {
            if (! array_key_exists($key, $answers)) {
                continue;
            }

            $value = $answers[$key];
            if (is_array($value)) {
                $value = $value[0] ?? '';
            }

            if ($value === null || $value === '') {
                continue;
            }

            if (is_bool($value)) {
                return $value ? 'true' : 'false';
            }

            return (string) $value;
        }

        return null;
    }

    private function normalizePhoneAnswer(array $question, string $id, string $value): string
    {
        if ($this->isPhoneQuestion($question, $id)) {
            return $this->normalizePhoneForBokun($value);
        }

        return $value;
    }

    private function isPhoneQuestion(array $question, string $id): bool
    {
        if (in_array($id, ['phoneNumber', 'phone'], true)) {
            return true;
        }

        $format = strtoupper((string) ($question['dataFormat'] ?? $question['data_format'] ?? ''));

        return $format === 'PHONE_NUMBER';
    }

    /**
     * Bókun validates phones as compact E.164 (e.g. +447480264413), not spaced display forms.
     */
    private function normalizePhoneForBokun(string $phone): string
    {
        $phone = trim($phone);
        if ($phone === '') {
            return '';
        }

        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if ($digits === '') {
            return '';
        }

        if (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        }

        if (str_starts_with($digits, '44')) {
            return '+'.$digits;
        }

        if (str_starts_with($digits, '0')) {
            return '+44'.substr($digits, 1);
        }

        if (str_starts_with($phone, '+')) {
            return '+'.$digits;
        }

        return '+44'.$digits;
    }

    private function splitCustomerName(array $input): array
    {
        $name = trim((string) ($input['customer_name'] ?? ''));
        $parts = preg_split('/\s+/', $name) ?: [];
        $firstName = $parts[0] ?? 'Guest';
        $lastName = implode(' ', array_slice($parts, 1)) ?: $firstName;

        return [$firstName, $lastName];
    }

    private function matchingOptionValue(array $options, array $preferred): ?string
    {
        $values = [];

        foreach ($options as $option) {
            if (! is_array($option)) {
                continue;
            }

            $value = $option['value'] ?? $option['id'] ?? null;

            if ($value === null || $value === '') {
                continue;
            }

            $values[] = (string) $value;
        }

        foreach ($preferred as $want) {
            foreach ($values as $value) {
                if (strcasecmp($value, (string) $want) === 0) {
                    return $value;
                }
            }
        }

        return null;
    }

    private function pickCheckoutOption(array $optionsResponse): string
    {
        $options = $optionsResponse['options']
            ?? $optionsResponse['checkoutOptions']
            ?? (array_is_list($optionsResponse) ? $optionsResponse : []);

        foreach ($options as $option) {
            $methods = $option['paymentMethods']['allowedMethods'] ?? $option['allowedMethods'] ?? [];
            if (in_array('RESERVE_FOR_EXTERNAL_PAYMENT', $methods, true)) {
                return (string) ($option['type'] ?? 'CUSTOMER_FULL_PAYMENT');
            }
        }

        $first = $options[0]['type'] ?? $optionsResponse['type'] ?? 'CUSTOMER_FULL_PAYMENT';

        return (string) $first;
    }

    /**
     * Amount and currency Bókun expects on confirm-reserved (supplier booking currency).
     *
     * @return array{currency: string, cents: int}
     */
    private function resolveBokunPayment(Order $order, BokunClient $client): array
    {
        $code = $order->bokun_confirmation_code;
        if (! $code) {
            throw new BokunException('Missing Bókun confirmation code.');
        }

        $remote = $client->getBooking($code);
        $currency = BokunBookingAmount::bookingCurrency($remote)
            ?? strtoupper((string) ($order->bokun_currency ?: $order->currency ?: CheckoutCurrency::code()));

        $cents = BokunBookingAmount::unpaidCents($remote, $currency);
        if ($cents !== null && $cents > 0) {
            return ['currency' => $currency, 'cents' => $cents];
        }

        $storedCurrency = strtoupper((string) ($order->bokun_currency ?? ''));
        if (
            $storedCurrency !== ''
            && $storedCurrency === $currency
            && (int) $order->bokun_total_amount > 0
        ) {
            return ['currency' => $currency, 'cents' => (int) $order->bokun_total_amount];
        }

        Log::warning('Bókun confirm: using customer order total (legacy fallback)', [
            'order_number' => $order->order_number,
            'total_amount' => $order->total_amount,
            'bokun_currency' => $currency,
        ]);

        return [
            'currency' => strtoupper((string) ($order->currency ?: CheckoutCurrency::code())),
            'cents' => (int) $order->total_amount,
        ];
    }

    private function clientForTour(Tour $tour): BokunClient
    {
        return BokunAccount::apiClientForTour($tour);
    }

    /**
     * @param  array<string, mixed>  $prices
     * @return array<string, int>
     */
    private function liveCategoryCentsFromPrices(array $prices): array
    {
        $liveById = [];

        foreach ($prices['by_id'] ?? [] as $id => $row) {
            if (is_array($row) && isset($row['price_cents'])) {
                $liveById[(string) $id] = (int) $row['price_cents'];
            }
        }

        if ($liveById === [] && ! empty($prices['adult_cents'])) {
            $liveById['_default'] = (int) $prices['adult_cents'];
        }

        return $liveById;
    }

    private function pricePassengers(Tour $tour, TourOption $option, array $passengers, array $prices): array
    {
        $adultCents = (int) ($prices['adult_cents'] ?? $tour->adult_price ?? $option->price);
        $childCents = (int) ($prices['child_cents'] ?? $tour->child_price ?? $adultCents);
        $byId = $prices['by_id'] ?? [];
        $priced = [];

        foreach ($passengers as $row) {
            $id = $row['id'];
            $fromById = $byId[$id] ?? $byId[(string) $id] ?? null;
            $cents = 0;

            if (is_array($fromById)) {
                $cents = (int) ($fromById['price_cents'] ?? 0);
            } elseif (is_numeric($fromById)) {
                $cents = (int) $fromById;
            }

            if ($cents < 1) {
                $cents = $tour->fallbackPriceCentsForCategory($row, $option->price) ?: ($tour->isChildLikeTicket($row['ticketCategory'] ?? null) ? $childCents : $adultCents);
            }

            $priced[] = [
                ...$row,
                'price_cents' => $cents,
                'price' => round($cents / 100, 2),
            ];
        }

        return $priced;
    }

    private function forgetAvailabilityCache(Tour $tour, string $date): void
    {
        Cache::forget(sprintf(
            'bokun-availability:v3:%s:%s:%s:%s:%s',
            $tour->id,
            (int) $tour->bokun_account_id,
            $tour->bokun_id,
            $date,
            $date,
        ));
    }

    /**
     * Apply admin product discount on the Bókun reservation (list price → sale price).
     */
    private function syncProductDiscountOnBokunBooking(
        BokunClient $client,
        array $submit,
        Tour $tour,
        int $listSubtotalCents,
        string $currency,
        string $confirmationCode,
    ): ?int {
        $discountPercentage = TourProductDiscount::bokunDiscountPercentage($tour, $listSubtotalCents);
        if ($discountPercentage === null || $discountPercentage <= 0) {
            return null;
        }

        $activityBookingId = $this->firstActivityBookingId($submit);

        if ($activityBookingId === null) {
            try {
                $remote = $client->getBooking($confirmationCode);
                $activityBookingId = $this->firstActivityBookingId(['booking' => $remote]);
            } catch (BokunException $e) {
                Log::warning('Bókun product discount: could not load booking for activity id', [
                    'confirmation_code' => $confirmationCode,
                    'error' => $e->getMessage(),
                ]);

                return null;
            }
        }

        if ($activityBookingId === null) {
            Log::warning('Bókun product discount: missing activity booking id on reservation', [
                'confirmation_code' => $confirmationCode,
            ]);

            return null;
        }

        $listBeforeCents = null;
        try {
            $beforeBooking = $client->getBooking($confirmationCode);
            $listBeforeCents = BokunBookingAmount::unpaidCents($beforeBooking, $currency);
        } catch (BokunException) {
            $listBeforeCents = null;
        }

        try {
            $client->editBooking([[
                'type' => 'EditActivityDiscountAction',
                'activityBookingId' => $activityBookingId,
                'discountPercentage' => $discountPercentage,
                'applyToExtras' => false,
                'applyToPickupAndDropoff' => false,
            ]]);
        } catch (BokunException $e) {
            Log::warning('Bókun product discount: edit booking discount failed', [
                'confirmation_code' => $confirmationCode,
                'activity_booking_id' => $activityBookingId,
                'discount_percentage' => $discountPercentage,
                'error' => $e->getMessage(),
            ]);

            return null;
        }

        try {
            $remoteBooking = $client->getBooking($confirmationCode);
            $cents = BokunBookingAmount::unpaidCents($remoteBooking, $currency);

            if ($cents !== null && $cents > 0 && $listBeforeCents !== null && $listBeforeCents > 0) {
                $siteRatio = TourProductDiscount::applyToTour($tour, $listSubtotalCents) / max(1, $listSubtotalCents);
                $bokunRatio = $cents / $listBeforeCents;
                if (abs($siteRatio - $bokunRatio) > 0.015) {
                    Log::info('Bókun discount ratio vs site checkout (different currencies expected)', [
                        'confirmation_code' => $confirmationCode,
                        'site_discount_ratio' => round($siteRatio, 4),
                        'bokun_discount_ratio' => round($bokunRatio, 4),
                        'discount_percentage_applied' => $discountPercentage,
                    ]);
                }
            }

            return $cents !== null && $cents > 0 ? $cents : null;
        } catch (BokunException $e) {
            Log::warning('Bókun product discount: could not read unpaid amount after discount', [
                'confirmation_code' => $confirmationCode,
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }

    private function firstActivityBookingId(array $payload): ?int
    {
        $booking = $payload['booking'] ?? $payload;
        $rows = $booking['activityBookings'] ?? $booking['productBookings'] ?? [];

        if (! is_array($rows)) {
            return null;
        }

        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }

            foreach (['id', 'activityBookingId', 'bookingId'] as $key) {
                if (! empty($row[$key])) {
                    return (int) $row[$key];
                }
            }
        }

        return null;
    }
}
