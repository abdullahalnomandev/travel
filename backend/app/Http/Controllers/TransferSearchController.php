<?php

namespace App\Http\Controllers;

use App\Services\Bokun\BokunAvailabilityService;
use App\Services\Bokun\BokunException;
use App\Models\Tour;
use App\Support\TransferRouteSearchSupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class TransferSearchController extends Controller
{
    public function fromLocations(): JsonResponse
    {
        return response()->json([
            'data' => [
                'locations' => TransferRouteSearchSupport::fromLocations(),
            ],
        ]);
    }

    public function toLocations(Request $request): JsonResponse
    {
        $from = trim($request->string('from')->toString());
        if ($from === '') {
            return response()->json(['message' => 'From location is required.'], 422);
        }

        $message = null;
        if (TransferRouteSearchSupport::isDropoffOnlyLabel($from)) {
            $message = 'This location is a drop-off only. Choose a pickup location in From.';
        }

        $date = trim($request->string('date')->toString());
        $onDate = preg_match('/^\d{4}-\d{2}-\d{2}/', $date, $m) ? $m[0] : null;

        $locations = TransferRouteSearchSupport::toLocationsForFrom($from, $onDate);

        if ($locations === [] && $message === null && $from !== '') {
            $message = 'No destinations found for this pickup. Select a pickup from the From list.';
        }

        return response()->json([
            'data' => [
                'from' => $from,
                'locations' => $locations,
                'message' => $message,
            ],
        ]);
    }

    public function availableDates(Request $request, BokunAvailabilityService $availability): JsonResponse
    {
        $validated = Validator::make($request->all(), [
            'from' => ['required', 'string', 'max:500'],
            'to' => ['required', 'string', 'max:500'],
            'direction' => ['required', 'in:outbound,return'],
            'min_date' => ['nullable', 'date'],
        ])->validate();

        $from = trim($validated['from']);
        $to = trim($validated['to']);
        $direction = $validated['direction'];
        $minDate = $validated['min_date'] ?? null;

        $tourIds = $direction === 'return'
            ? TransferRouteSearchSupport::returnTourIds($from, $to)
            : TransferRouteSearchSupport::outboundTourIds($from, $to);

        if ($tourIds === []) {
            return response()->json([
                'data' => [
                    'dates' => [],
                    'message' => $direction === 'return'
                        ? 'No return transfer is available for this route.'
                        : 'No outbound transfer is available for this route.',
                ],
            ]);
        }

        $dates = TransferRouteSearchSupport::liveBookableDatesForRouteTours(
            $tourIds,
            $minDate,
            $availability,
        );

        return response()->json([
            'data' => [
                'direction' => $direction,
                'tour_ids' => $tourIds,
                'dates' => $dates,
            ],
        ]);
    }

    public function quote(Request $request, BokunAvailabilityService $availability): JsonResponse
    {
        $validated = Validator::make($request->all(), [
            'from' => ['required', 'string', 'max:500'],
            'to' => ['required', 'string', 'max:500'],
            'departure_date' => ['required', 'date', 'after_or_equal:today'],
            'return_date' => ['nullable', 'date', 'after_or_equal:departure_date'],
            'trip_type' => ['required', 'in:one_way,return'],
            'passengers' => ['nullable', 'integer', 'min:1', 'max:50'],
        ])->validate();

        $from = trim($validated['from']);
        $to = trim($validated['to']);
        $departure = $validated['departure_date'];
        $returnDate = $validated['return_date'] ?? null;
        $tripType = $validated['trip_type'];
        $guests = max(1, (int) ($validated['passengers'] ?? 1));

        $outboundTourIds = TransferRouteSearchSupport::outboundTourIds($from, $to);
        if ($outboundTourIds === []) {
            return response()->json([
                'message' => 'No outbound transfer is available for this route.',
            ], 422);
        }

        $outbound = TransferRouteSearchSupport::bestPriceForRouteOnDate($outboundTourIds, $departure, $guests);
        if (! $outbound) {
            return response()->json([
                'message' => 'No pricing is available for the selected departure date.',
            ], 422);
        }

        $return = null;
        $returnMessage = null;

        if ($tripType === 'return') {
            if (! $returnDate) {
                return response()->json(['message' => 'Return date is required for a return trip.'], 422);
            }

            $returnTourIds = TransferRouteSearchSupport::returnTourIds($from, $to);
            if ($returnTourIds === []) {
                return response()->json([
                    'message' => 'No return transfer is available for this route.',
                ], 422);
            }

            $return = TransferRouteSearchSupport::bestPriceForRouteOnDate($returnTourIds, $returnDate, $guests);
            if (! $return) {
                return response()->json([
                    'message' => 'No pricing is available for the selected return date.',
                ], 422);
            }

            if ((int) $return['tour_id'] !== (int) $outbound['tour_id']) {
                $returnMessage = 'Return uses a separate transfer product.';
            }
        }

        $outboundLive = $this->livePriceCheck($availability, (int) $outbound['tour_id'], $departure, $guests, $outbound);
        if ($outboundLive === null) {
            return response()->json([
                'message' => 'Departure date is no longer available. Please choose another date.',
            ], 422);
        }

        $returnLive = null;
        if ($return) {
            $returnLive = $this->livePriceCheck($availability, (int) $return['tour_id'], $returnDate, $guests, $return);
            if ($returnLive === null) {
                return response()->json([
                    'message' => 'Return date is no longer available. Please choose another date.',
                ], 422);
            }
        }

        $outCents = (int) $outboundLive['price_cents'];
        $retCents = $returnLive ? (int) $returnLive['price_cents'] : 0;
        $currency = (string) ($outboundLive['currency'] ?? 'USD');

        return response()->json([
            'data' => [
                'trip_type' => $tripType,
                'currency' => $currency,
                'passengers' => $guests,
                'outbound' => [
                    ...$outboundLive,
                    'from' => $from,
                    'to' => $to,
                    'date' => $departure,
                ],
                'return' => $returnLive ? [
                    ...$returnLive,
                    'from' => $to,
                    'to' => $from,
                    'date' => $returnDate,
                ] : null,
                'return_message' => $returnMessage,
                'total_cents' => $outCents + $retCents,
                'total' => round(($outCents + $retCents) / 100, 2),
            ],
        ]);
    }

    /**
     * @param  array{tour_id: int, price_cents: int, currency: string, bokun_rate_id: int|null, start_time_id: int|null}  $cached
     * @return array{tour_id: int, price_cents: int, currency: string, bokun_rate_id: int|null, start_time_id: int|null}|null
     */
    private function livePriceCheck(
        BokunAvailabilityService $availability,
        int $tourId,
        string $date,
        int $guests,
        array $cached,
    ): ?array {
        $tour = Tour::query()->published()->find($tourId);
        if (! $tour) {
            return null;
        }

        try {
            $live = $availability->fetchLiveNormalized($tour, $date);
        } catch (BokunException) {
            return null;
        }

        $slots = collect($live['slots'] ?? [])
            ->filter(fn ($slot) => is_array($slot) && ($slot['date'] ?? '') === $date);

        $rateId = $cached['bokun_rate_id'] ?? null;
        $startTimeId = $cached['start_time_id'] ?? null;

        $slot = $slots->first(function ($item) use ($rateId, $startTimeId) {
            if ($startTimeId && (int) ($item['start_time_id'] ?? 0) !== (int) $startTimeId) {
                return false;
            }
            if ($rateId) {
                return isset($item['prices'][$rateId]) || isset($item['prices'][(string) $rateId]);
            }

            return true;
        }) ?? $slots->first();

        if (! is_array($slot)) {
            return null;
        }

        if (! empty($slot['sold_out'])) {
            return null;
        }

        $unlimited = (bool) ($slot['unlimited'] ?? false);
        $count = (int) ($slot['availability_count'] ?? 0);
        if (! $unlimited && $count < $guests) {
            return null;
        }

        $prices = is_array($slot['prices'] ?? null) ? $slot['prices'] : [];
        $rateKey = $rateId ? (string) $rateId : (string) array_key_first($prices);
        $ratePrice = $prices[$rateKey] ?? $prices[(int) $rateKey] ?? null;
        if (! is_array($ratePrice)) {
            return null;
        }

        $cents = (int) ($ratePrice['adult_cents'] ?? 0);
        if ($cents < 1) {
            return null;
        }

        return [
            'tour_id' => $tourId,
            'price_cents' => $tour->discountedCents($cents),
            'original_price_cents' => $cents,
            'currency' => (string) ($ratePrice['currency'] ?? $slot['currency'] ?? $cached['currency']),
            'bokun_rate_id' => $rateId ? (int) $rateId : (int) $rateKey,
            'start_time_id' => isset($slot['start_time_id']) ? (int) $slot['start_time_id'] : null,
        ];
    }
}
