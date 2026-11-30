<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Jobs\FulfillOrderJob;
use App\Mail\OrderConfirmedMail;
use App\Mail\AdminOrderEventMail;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Tour;
use App\Models\TourOption;
use App\Models\User;
use App\Services\Bokun\BokunBookingService;
use App\Services\Bokun\BokunClient;
use App\Services\Bokun\BokunException;
use App\Services\CouponService;
use App\Services\EmailNotificationService;
use App\Services\NotificationService;
use App\Services\OrderPaidCheckoutService;
use App\Services\Rapyd\RapydCheckoutCompletionService;
use App\Services\Rapyd\RapydCheckoutService;
use App\Services\StripeCheckoutCompletionService;
use App\Services\TicketPdfService;
use App\Services\TourFavoriteService;
use App\Services\WalletService;
use App\Services\TourLivePricing;
use App\Support\CheckoutCurrency;
use App\Support\TourImageStorage;
use App\Support\TourProductDiscount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Stripe\Checkout\Session;
use Stripe\Stripe;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class OrderController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly NotificationService $notifications,
        private readonly CouponService $coupons,
        private readonly TourFavoriteService $tourFavorites,
        private readonly TicketPdfService $ticketPdf,
        private readonly BokunBookingService $bokun,
        private readonly OrderPaidCheckoutService $orderPaidCheckout,
        private readonly EmailNotificationService $emailNotification,
        private readonly StripeCheckoutCompletionService $stripeCheckoutCompletion,
        private readonly RapydCheckoutService $rapydCheckout,
        private readonly RapydCheckoutCompletionService $rapydCheckoutCompletion,
        private readonly TourLivePricing $livePricing,
        private readonly WalletService $wallet,
    ) {}

    public function confirmCheckout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'session_id' => ['nullable', 'string', 'max:255'],
            'rapyd_checkout_id' => ['nullable', 'string', 'max:255'],
            'order_number' => ['nullable', 'string', 'max:32'],
        ]);

        $hasSession = ! empty($validated['session_id']);
        $hasRapyd = ! empty($validated['rapyd_checkout_id']);
        $hasOrder = ! empty($validated['order_number']);

        if (! $hasSession && ! $hasRapyd && ! $hasOrder) {
            return response()->json(['message' => 'Missing checkout reference.'], 422);
        }

        try {
            if ($hasRapyd) {
                $order = $this->rapydCheckoutCompletion->completeFromCheckoutId(
                    $validated['rapyd_checkout_id'],
                    $validated['order_number'] ?? null,
                );
            } elseif ($hasSession) {
                $order = $this->stripeCheckoutCompletion->completeFromSessionId(
                    (string) $validated['session_id'],
                    $validated['order_number'] ?? null,
                );
            } else {
                $order = $this->rapydCheckoutCompletion->completeFromOrderNumber(
                    (string) $validated['order_number'],
                );
            }
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (\Throwable $e) {
            Log::error('Checkout confirm failed', [
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Unable to confirm payment. Please try again shortly.',
            ], 502);
        }

        $order = $order->fresh(['payment', 'tour']);
        $this->wallet->settlePaidOrder($order);

        return response()->json([
            'order_number' => $order->order_number,
            'status' => $order->status,
            'payment_status' => $order->payment?->status,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'tour_id' => ['required', 'integer', 'exists:tours,id'],
            'tour_option_id' => ['required', 'integer', 'exists:tour_options,id'],
            'tour_date' => ['required', 'date', 'after_or_equal:today'],
            'tour_time' => ['required', 'string', 'max:20'],
            'adults' => ['nullable', 'integer', 'min:0', 'max:50'],
            'children' => ['nullable', 'integer', 'min:0', 'max:50'],
            'passengers' => ['nullable', 'array', 'max:20'],
            'passengers.*.id' => ['required'],
            'passengers.*.quantity' => ['required', 'integer', 'min:0', 'max:50'],
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_email' => ['required', 'email', 'max:255'],
            'customer_phone' => ['required', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'coupon_code' => ['nullable', 'string', 'max:50'],
            'bokun_start_time_id' => ['nullable', 'integer'],
            'bokun_pickup_place_id' => ['nullable', 'integer'],
            'bokun_dropoff_place_id' => ['nullable', 'integer'],
            'bokun_answers' => ['nullable', 'array'],
            'payment_method' => ['nullable', 'string', 'in:stripe,dummy,rapyd'],
            'payment_country' => ['nullable', 'string', 'size:2', 'alpha'],
            'frontend_locale' => ['nullable', 'string', 'max:12'],
            'checkout_return_query' => ['nullable', 'string', 'max:2000'],
        ]);

        $paymentMethod = $validated['payment_method'] ?? 'stripe';

        if ($paymentMethod === 'dummy' && ! config('payment.dummy')) {
            return response()->json(['message' => 'Dummy payment is not available.'], 422);
        }

        if ($paymentMethod === 'rapyd' && ! $this->rapydCheckout->clientConfigured()) {
            return response()->json(['message' => 'Rapyd payment is not available.'], 422);
        }

        $tour = Tour::query()->published()->findOrFail($validated['tour_id']);
        $option = TourOption::query()
            ->where('tour_id', $tour->id)
            ->where('is_active', true)
            ->findOrFail($validated['tour_option_id']);

        $passengers = $tour->resolvePassengerSelections($validated);
        $counts = $tour->passengerCounts($passengers);
        $adults = $counts['adults'];
        $children = $counts['children'];
        $guestCount = $counts['guest_count'];

        if ($guestCount < 1) {
            return response()->json(['message' => 'At least one guest is required.'], 422);
        }

        $minGuests = $option->minGuests();
        $maxGuests = $tour->maxBookingQuantity($option);

        if ($guestCount < $minGuests) {
            return response()->json([
                'message' => $minGuests === 1
                    ? 'At least one guest is required.'
                    : "This option requires at least {$minGuests} guests.",
            ], 422);
        }

        if ($guestCount > $maxGuests) {
            return response()->json([
                'message' => "This option allows a maximum of {$maxGuests} per booking.",
            ], 422);
        }

        $liveById = $tour->isFromBokun()
            ? $this->livePricing->liveCategoryPrices($tour, $option, $validated)
            : [];

        $adultPriceCents = (int) ($tour->adult_price ?? $option->price);
        $bokunReservation = null;
        $orderNumber = Order::generateOrderNumber();

        if ($tour->isFromBokun() && ! $this->bokun->skipsRemoteBooking()) {
            try {
                $bokunReservation = $this->bokun->reserve($tour, $option, [
                    ...$validated,
                    'passengers' => $passengers,
                    'adults' => $adults,
                    'children' => $children,
                    'order_number' => $orderNumber,
                ]);
            } catch (BokunException $e) {
                $canProceedWithoutBokun =
                    ($this->bokun->isMissingPickupPlaceError($e)
                        && ! $this->bokun->requiresCustomerPickupPlace($tour, $option))
                    || ($this->bokun->isMissingDropoffPlaceError($e)
                        && ! $this->bokun->requiresCustomerDropoffPlace($tour, $option));

                if ($canProceedWithoutBokun) {
                    Log::warning('Bókun transfer place not in catalog; order proceeds without Bókun reservation', [
                        'tour_id' => $tour->id,
                        'option_id' => $option->id,
                        'error' => $e->getMessage(),
                    ]);
                } else {
                    $status = match (true) {
                        $e->status === 429 => 429,
                        $e->status >= 500 => 502,
                        default => 422,
                    };

                    return response()->json(['message' => $this->publicBokunMessage($e)], $status);
                }
            }

            if (is_array($bokunReservation)) {
                $adultPriceCents = (int) ($bokunReservation['adult_cents'] ?? $adultPriceCents);
            }
        }

        $subtotalAmount = $tour->subtotalCentsForPassengers($passengers, $option, $liveById);
        $pricedPassengers = $tour->passengersWithSiteListCents($passengers, $option, $liveById);

        $productDiscount = TourProductDiscount::amountForSubtotal($tour, $subtotalAmount);
        $remainingAfterProduct = max(0, $subtotalAmount - $productDiscount);

        $coupon = null;
        $couponDiscount = 0;

        if (! empty($validated['coupon_code'])) {
            $coupon = $this->coupons->findByCode($validated['coupon_code']);

            if (! $coupon) {
                return response()->json(['message' => 'Invalid coupon code.'], 422);
            }

            $couponResult = $this->coupons->validateForTour($coupon, $tour, $subtotalAmount);
            $couponDiscount = min((int) $couponResult['discount_amount'], $remainingAfterProduct);
        }

        $discountAmount = $productDiscount + $couponDiscount;
        $totalAmount = max(0, $subtotalAmount - $discountAmount);
        $couponSnapshot = $coupon ? $this->coupons->orderSnapshot($coupon) : [];
        if ($productDiscount > 0) {
            $couponSnapshot['product_discount'] = [
                'type' => $tour->discount_type,
                'value' => (int) $tour->discount_value,
                'amount' => $productDiscount,
                'scope' => 'admin',
            ];
        }

        $user = $request->user();
        $userId = $user?->id;

        if (! $userId) {
            $userId = User::query()
                ->where('email', $validated['customer_email'])
                ->where('role', 'user')
                ->value('id');
        }

        $order = Order::query()->create([
            'order_number' => $orderNumber,
            'tour_id' => $tour->id,
            'tour_option_id' => $option->id,
            'user_id' => $userId,
            'tour_slug' => $tour->slug,
            'customer_name' => $validated['customer_name'],
            'customer_email' => $validated['customer_email'],
            'customer_phone' => $validated['customer_phone'] ?? null,
            'notes' => $validated['notes'] ?? null,
            'tour_title' => $tour->title,
            'tour_location' => $tour->location,
            'tour_image' => $tour->image,
            'tour_description' => $tour->description,
            'tour_option_name' => $option->name,
            'tour_option_description' => $option->description,
            'tour_duration' => $option->duration,
            'tour_date' => $validated['tour_date'],
            'tour_time' => is_array($bokunReservation)
                ? ($bokunReservation['start_time'] ?? $validated['tour_time'])
                : $validated['tour_time'],
            'adults' => $adults,
            'children' => $children,
            'passengers' => $pricedPassengers,
            'unit_price' => $adultPriceCents,
            'guest_count' => $guestCount,
            'subtotal_amount' => $subtotalAmount,
            'product_discount' => $productDiscount,
            'coupon_discount' => $couponDiscount,
            'coupon_id' => $coupon?->id,
            'coupon_snapshot' => $couponSnapshot !== [] ? $couponSnapshot : null,
            'total_amount' => $totalAmount,
            'bokun_total_amount' => is_array($bokunReservation) && isset($bokunReservation['bokun_total_cents'])
                ? (int) $bokunReservation['bokun_total_cents']
                : null,
            'bokun_currency' => is_array($bokunReservation)
                ? ($bokunReservation['bokun_currency'] ?? null)
                : null,
            'currency' => CheckoutCurrency::code(),
            'cancellation_hours' => $tour->cancellation_time,
            'status' => Order::STATUS_PENDING,
            'bokun_confirmation_code' => is_array($bokunReservation)
                ? ($bokunReservation['confirmation_code'] ?? null)
                : null,
            'bokun_booking_id' => is_array($bokunReservation)
                ? ($bokunReservation['booking_id'] ?? null)
                : null,
            'bokun_status' => is_array($bokunReservation) ? Order::BOKUN_RESERVED : null,
            'bokun_start_time_id' => is_array($bokunReservation)
                ? ($bokunReservation['start_time_id'] ?? null)
                : null,
            'bokun_rate_id' => is_array($bokunReservation)
                ? ($bokunReservation['rate_id'] ?? null)
                : ($option->bokun_rate_id ?? null),
            'bokun_answers' => is_array($bokunReservation) && ! empty($bokunReservation['answers'])
                ? $bokunReservation['answers']
                : null,
            'bokun_pickup_place_id' => is_array($bokunReservation)
                ? ($bokunReservation['pickup_place_id'] ?? ($validated['bokun_pickup_place_id'] ?? null))
                : ($validated['bokun_pickup_place_id'] ?? null),
            'bokun_dropoff_place_id' => is_array($bokunReservation)
                ? ($bokunReservation['dropoff_place_id'] ?? ($validated['bokun_dropoff_place_id'] ?? null))
                : ($validated['bokun_dropoff_place_id'] ?? null),
            'bokun_reserved_at' => $bokunReservation ? now() : null,
        ]);

        $this->tourFavorites->removeTourForUser($user, $tour->id);

        $frontendUrl = rtrim(config('services.stripe.frontend_url'), '/');

        if ($paymentMethod === 'dummy') {
            $payment = Payment::query()->create([
                'order_id' => $order->id,
                'transaction_number' => Payment::generateTransactionNumber(),
                'amount' => $totalAmount,
                'currency' => $order->currency,
                'payment_method' => 'dummy',
                'status' => Payment::STATUS_PENDING,
                'stripe_metadata' => array_filter([
                    'dummy' => true,
                    'coupon_code' => $coupon?->code,
                    'coupon_discount' => $couponDiscount > 0 ? $couponDiscount : null,
                    'product_discount' => $productDiscount > 0 ? $productDiscount : null,
                ]),
            ]);

            $this->notifications->orderCreated($order->load('tour'));

            $this->activityLog()->log(
                $request->user(),
                ActivityLog::MODULE_ORDERS,
                ActivityLog::ACTION_CREATED,
                "New booking {$order->order_number} for {$order->tour_title}",
                $request,
                ['order_number' => $order->order_number, 'total_amount' => $totalAmount],
                Order::class,
                $order->id,
            );

            $this->orderPaidCheckout->complete($order->fresh(), $payment);

            // Send order confirmation email to customer (dummy payment)
            if ($this->emailNotification->shouldSendOrderConfirmedEmail($order->user)) {
                Mail::to($order->customer_email)->send(new OrderConfirmedMail($order));
            }

            if ($this->emailNotification->shouldSendAdminNewOrderEmail()) {
                $this->emailNotification->sendToAdmin(
                    'new_order',
                    fn ($admin) => new AdminOrderEventMail($admin, $order, 'created'),
                );
            }

            $this->activityLog()->logSystem(
                ActivityLog::MODULE_PAYMENTS,
                ActivityLog::ACTION_PAID,
                "Payment received for order {$order->order_number} (dummy)",
                ['order_number' => $order->order_number, 'amount' => $totalAmount],
                Order::class,
                $order->id,
            );

            return response()->json([
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'success_url' => $this->checkoutSuccessUrl($frontendUrl, $order),
                'coupon_discount' => $couponDiscount,
                'product_discount' => $productDiscount,
                'total_amount' => $totalAmount,
            ], 201);
        }

        if ($paymentMethod === 'rapyd') {
            $country = strtoupper((string) ($validated['payment_country'] ?? 'IS'));

            if (! preg_match('/^[A-Z]{2}$/', $country)) {
                if ($bokunReservation) {
                    $this->bokun->abort($order);
                }
                $order->update(['status' => Order::STATUS_FAILED]);

                return response()->json(['message' => 'Invalid payment country code.'], 422);
            }

            try {
                [$rapydSuccessUrl, $rapydCancelUrl] = $this->rapydHostedRedirectUrls(
                    $frontendUrl,
                    $order,
                    $tour,
                    $validated,
                );

                $hosted = $this->rapydCheckout->createHostedCheckout(
                    $order,
                    $country,
                    $rapydSuccessUrl,
                    $rapydCancelUrl,
                );
            } catch (\Throwable $e) {
                Log::error('Rapyd checkout session failed', [
                    'order_number' => $order->order_number,
                    'message' => $e->getMessage(),
                ]);

                if ($bokunReservation) {
                    $this->bokun->abort($order);
                }

                $order->update(['status' => Order::STATUS_FAILED]);

                return response()->json([
                    'message' => 'Unable to start payment. Please try again.',
                ], 502);
            }

            $this->rapydCheckout->recordPendingPayment(
                $order,
                $hosted['checkout_id'],
                $hosted['redirect_url'],
                $totalAmount,
                $coupon?->code,
                $couponDiscount,
                $productDiscount,
            );

            $this->notifications->orderCreated($order->load('tour'));

            $this->activityLog()->log(
                $request->user(),
                ActivityLog::MODULE_ORDERS,
                ActivityLog::ACTION_CREATED,
                "New booking {$order->order_number} for {$order->tour_title}",
                $request,
                ['order_number' => $order->order_number, 'total_amount' => $totalAmount],
                Order::class,
                $order->id,
            );

            return response()->json([
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'checkout_url' => $hosted['redirect_url'],
                'coupon_discount' => $couponDiscount,
                'product_discount' => $productDiscount,
                'total_amount' => $totalAmount,
            ], 201);
        }

        Stripe::setApiKey(config('services.stripe.secret'));

        $lineItems = [];

        foreach ($pricedPassengers as $row) {
            $quantity = (int) ($row['quantity'] ?? 0);
            $unitAmount = (int) ($row['price_cents'] ?? 0);

            if ($quantity < 1 || $unitAmount < 1) {
                continue;
            }

            $title = $row['title'] ?? 'Guest';

            $lineItems[] = [
                'price_data' => [
                    'currency' => strtolower($order->currency),
                    'product_data' => [
                        'name' => $order->tour_title.' — '.$order->tour_option_name.' ('.$title.')',
                        'description' => 'Date: '.$order->tour_date->format('M j, Y').' at '.$order->tour_time,
                    ],
                    'unit_amount' => $unitAmount,
                ],
                'quantity' => $quantity,
            ];
        }

        if ($discountAmount > 0) {
            $lineItems = [[
                'price_data' => [
                    'currency' => strtolower($order->currency),
                    'product_data' => [
                        'name' => $order->tour_title.' — '.$order->tour_option_name,
                        'description' => 'Date: '.$order->tour_date->format('M j, Y').' at '.$order->tour_time,
                    ],
                    'unit_amount' => $totalAmount,
                ],
                'quantity' => 1,
            ]];
        }

        $sessionPayload = [
            'mode' => 'payment',
            'customer_email' => $order->customer_email,
            'line_items' => $lineItems,
            'metadata' => [
                'order_id' => (string) $order->id,
                'order_number' => $order->order_number,
            ],
            'success_url' => $this->checkoutSuccessUrl($frontendUrl, $order, stripeSessionPlaceholder: true),
            'cancel_url' => $this->checkoutCancelUrl($frontendUrl, $tour, $validated),
        ];

        if ($bokunReservation) {
            $sessionPayload['expires_at'] = now()->addMinutes(31)->timestamp;
        }

        try {
            $session = Session::create($sessionPayload);
        } catch (\Throwable $e) {
            Log::error('Stripe Checkout session failed', [
                'order_number' => $order->order_number,
                'message' => $e->getMessage(),
            ]);

            if ($bokunReservation) {
                $this->bokun->abort($order);
            }

            $order->update([
                'status' => Order::STATUS_FAILED,
            ]);

            return response()->json([
                'message' => 'Unable to start payment. Please try again.',
            ], 502);
        }

        Payment::query()->create([
            'order_id' => $order->id,
            'transaction_number' => Payment::generateTransactionNumber(),
            'stripe_session_id' => $session->id,
            'stripe_checkout_url' => $session->url,
            'amount' => $totalAmount,
            'currency' => $order->currency,
            'payment_method' => 'stripe',
            'status' => Payment::STATUS_PENDING,
            'stripe_metadata' => array_filter([
                'checkout_session_id' => $session->id,
                'mode' => $session->mode,
                'payment_status' => $session->payment_status,
                'coupon_code' => $coupon?->code,
                'coupon_discount' => $couponDiscount > 0 ? $couponDiscount : null,
                'product_discount' => $productDiscount > 0 ? $productDiscount : null,
            ]),
        ]);

        $this->notifications->orderCreated($order->load('tour'));

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_ORDERS,
            ActivityLog::ACTION_CREATED,
            "New booking {$order->order_number} for {$order->tour_title}",
            $request,
            ['order_number' => $order->order_number, 'total_amount' => $totalAmount],
            Order::class,
            $order->id,
        );

        return response()->json([
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'checkout_url' => $session->url,
            'coupon_discount' => $couponDiscount,
            'product_discount' => $productDiscount,
            'total_amount' => $totalAmount,
        ], 201);
    }

    public function show(Order $order): JsonResponse
    {
        $order = $this->ensureFulfilled($order);
        $order->load('payment');

        $hasTicket = $order->ticket_pdf_path !== null
            && Storage::disk('local')->exists($order->ticket_pdf_path);

        return response()->json([
            'id' => $order->id,
            'order_number' => $order->order_number,
            'status' => $order->status,
            'status_label' => $order->admin_status_label,
            'customer_name' => $order->customer_name,
            'customer_email' => $order->customer_email,
            'tour_id' => $order->tour_id,
            'tour_title' => $order->tour_title,
            'tour_location' => $order->tour_location,
            'tour_image' => TourImageStorage::url($order->tour_image),
            'tour_option_name' => $order->tour_option_name,
            'tour_duration' => $order->tour_duration,
            'tour_date' => $order->tour_date->format('Y-m-d'),
            'tour_date_label' => $order->tour_date->format('M j, Y'),
            'tour_time' => $order->tour_time,
            'adults' => $order->adults,
            'children' => $order->children,
            'guest_count' => $order->guest_count,
            'total_amount' => $order->total_amount,
            'currency' => $order->currency,
            'fulfilled_at' => $order->fulfilled_at?->toIso8601String(),
            'email_sent' => $order->fulfilled_at !== null,
            'has_ticket' => $hasTicket,
            'ticket_url' => $hasTicket ? $this->signedTicketUrl($order) : null,
            'ticket_download_url' => $hasTicket ? $this->signedTicketUrl($order, download: true) : null,
        ]);
    }

    public function viewTicket(Request $request, Order $order): BinaryFileResponse|JsonResponse
    {
        if (! $order->isPaid()) {
            return response()->json(['message' => 'Order is not paid yet.'], 402);
        }

        $ticketPath = $this->resolveTicketFile($order);

        if (! $ticketPath) {
            return response()->json(['message' => 'Ticket not available yet. Please try again shortly.'], 404);
        }

        $disposition = $request->boolean('download') ? 'attachment' : 'inline';
        $filename = 'ticket-'.$order->order_number.'.pdf';

        return response()->file(
            Storage::disk('local')->path($ticketPath),
            [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => $disposition.'; filename="'.$filename.'"',
            ]
        );
    }

    public function downloadTicket(Request $request, Order $order)
    {
        $request->validate([
            'email' => ['required', 'email'],
        ]);

        if (strtolower($request->input('email')) !== strtolower($order->customer_email)) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if (! $order->isPaid()) {
            return response()->json(['message' => 'Order is not paid yet.'], 402);
        }

        $ticketPath = $this->resolveTicketFile($order);

        if (! $ticketPath) {
            return response()->json(['message' => 'Ticket not available yet. Please try again shortly.'], 404);
        }

        return Storage::disk('local')->download(
            $ticketPath,
            'ticket-'.$order->order_number.'.pdf'
        );
    }

    private function publicBokunMessage(BokunException $e): string
    {
        $raw = trim($e->getMessage());

        if ($raw === '' || str_contains(strtolower($raw), 'invalid json') || $e->status >= 500) {
            return 'Unable to reserve this experience right now. Please try a different date or time.';
        }

        if (str_contains($raw, 'pickupPlaceId') || str_contains(strtolower($raw), 'pick up')) {
            return 'Please choose a pickup location for this experience.';
        }

        if (str_contains($raw, 'dropoffPlaceId') || str_contains(strtolower($raw), 'drop off') || str_contains(strtolower($raw), 'drop-off')) {
            return 'Please choose a drop-off location for this experience.';
        }

        $fieldErrors = BokunClient::fieldErrorSummaries($e->body);

        if ($fieldErrors !== []) {
            return 'Invalid or missing answers: '.implode('; ', $fieldErrors);
        }

        if (str_contains($raw, 'Invalid or missing answers')) {
            return 'This experience needs extra guest details before it can be reserved. Please try another option or contact support.';
        }

        return $raw;
    }

    private function resolveTicketFile(Order $order): ?string
    {
        if (! $order->isPaid()) {
            return null;
        }

        if (! $order->fulfilled_at) {
            FulfillOrderJob::dispatchSync($order->id);
            $order->refresh();
        }

        try {
            $this->ticketPdf->refreshForOrder($order->fresh());
            $order->refresh();
        } catch (\Throwable) {
            return null;
        }

        $path = $order->ticket_pdf_path;

        return ($path && Storage::disk('local')->exists($path)) ? $path : null;
    }

    private function ensureFulfilled(Order $order): Order
    {
        if ($order->isPaid() && ! $order->fulfilled_at) {
            FulfillOrderJob::dispatchSync($order->id);
            $order->refresh();
        }

        return $order;
    }

    private function signedTicketUrl(Order $order, bool $download = false): string
    {
        $parameters = ['order' => $order->order_number];

        if ($download) {
            $parameters['download'] = 1;
        }

        return URL::temporarySignedRoute(
            'orders.ticket.view',
            now()->addDay(),
            $parameters
        );
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array{0: string, 1: string}
     */
    private function rapydHostedRedirectUrls(
        string $frontendUrl,
        Order $order,
        Tour $tour,
        array $validated,
    ): array {
        $success = $this->checkoutSuccessUrl($frontendUrl, $order);
        $cancel = $this->checkoutCancelUrl($frontendUrl, $tour, $validated);

        if (! $this->isLocalFrontendUrl($frontendUrl)) {
            return [$success, $cancel];
        }

        $sandboxSuccess = (string) config('services.rapyd.local_complete_url');
        $sandboxCancel = (string) config('services.rapyd.local_cancel_url');

        Log::info('Rapyd using sandbox redirect URLs (localhost FRONTEND_URL)', [
            'order_number' => $order->order_number,
            'complete_checkout_url' => $sandboxSuccess,
            'cancel_checkout_url' => $sandboxCancel,
            'site_success_would_be' => $success,
            'site_cancel_would_be' => $cancel,
        ]);

        return [$sandboxSuccess, $sandboxCancel];
    }

    private function isLocalFrontendUrl(string $url): bool
    {
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));

        return in_array($host, ['localhost', '127.0.0.1'], true)
            || str_ends_with($host, '.localhost');
    }

    private function checkoutSuccessUrl(string $frontendUrl, Order $order, bool $stripeSessionPlaceholder = false): string
    {
        $url = rtrim($frontendUrl, '/').'/checkout/success?order='.urlencode($order->order_number);

        if ($stripeSessionPlaceholder) {
            $url .= '&session_id={CHECKOUT_SESSION_ID}';
        }

        return $url;
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function checkoutCancelUrl(string $frontendUrl, Tour $tour, array $validated): string
    {
        $allowedLocales = ['en', 'it', 'es', 'zh', 'fr', 'de', 'ar'];
        $locale = in_array($validated['frontend_locale'] ?? '', $allowedLocales, true)
            ? $validated['frontend_locale']
            : 'en';

        $params = [];
        $rawQuery = trim((string) ($validated['checkout_return_query'] ?? ''));
        if ($rawQuery !== '') {
            parse_str(ltrim($rawQuery, '?'), $params);
        }
        $params['cancelled'] = '1';

        $query = http_build_query($params);

        return rtrim($frontendUrl, '/').'/'.$locale.'/tour/'.$tour->id.'/checkout'.($query !== '' ? '?'.$query : '');
    }
}
