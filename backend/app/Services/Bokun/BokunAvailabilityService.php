<?php

namespace App\Services\Bokun;

use App\Jobs\RefreshBokunTransferAvailabilityJob;
use App\Support\BokunPublicBookingHorizon;
use App\Support\BokunTransferAvailabilitySync;
use App\Support\BokunTransferCategorySupport;
use App\Support\CheckoutCurrency;
use App\Models\BokunAccount;
use App\Models\BokunTourAvailableDate;
use App\Models\BokunTourLocation;
use App\Models\BokunTransferAvailabilitySlot;
use App\Models\Tour;
use App\Models\TourOption;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class BokunAvailabilityService
{
    public function forTour(
        Tour $tour,
        ?string $start = null,
        ?string $end = null,
        bool $persistCatalogToDb = false,
        bool $includeTransfers = true,
    ): array {
        $start = $start ?: now()->toDateString();
        $end = $end ?: now()->addDays((int) config('services.bokun.booking_calendar_days', 90))->toDateString();

        if (! $tour->isFromBokun()) {
            $dates = $tour->activeAvailabilities
                ->pluck('date')
                ->map(fn ($date) => $date->toDateString())
                ->values()
                ->all();

            return [
                'from_bokun' => false,
                'booking_type' => null,
                'start' => $start,
                'end' => $end,
                'dates' => $dates,
                'slots' => [],
            ];
        }

        [$start, $end] = $this->clampAvailabilityWindow($start, $end);

        $isTransfer = BokunTransferCategorySupport::tourIsTransfer($tour);

        if ($isTransfer) {
            $stored = $this->availabilityFromTransferStorage($tour, $start, $end);
            if ($stored !== null) {
                $this->queueTransferAvailabilityRefresh($tour, $start, $end);

                if (! $includeTransfers) {
                    return $stored;
                }

                return [
                    ...$stored,
                    'transfers' => $this->transfersFromStoredLocations($tour),
                ];
            }

            $liveDays = max(7, (int) config('services.bokun.transfer_route_live_days', 35));
            $maxLiveEnd = Carbon::parse($start)->addDays($liveDays)->toDateString();
            if ($end > $maxLiveEnd) {
                $end = $maxLiveEnd;
            }
        }

        if (! BokunAccount::hasApiAccessForTour($tour)) {
            throw new BokunException('This tour is not currently bookable because Bókun is not connected.');
        }

        $accountId = (int) (BokunAccount::resolveForTour($tour)?->id ?? 0);
        $cacheKey = sprintf('bokun-availability:v3:%s:%s:%s:%s:%s', $tour->id, $accountId, $tour->bokun_id, $start, $end);

        $ttl = $persistCatalogToDb ? 120 : (int) config('services.bokun.availability_cache_seconds', 300);
        $liveTimeout = $isTransfer ? 12 : null;

        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            $data = $cached;
        } else {
            $started = microtime(true);
            $client = BokunAccount::apiClientForTour($tour);

            try {
                $raw = $client->getAvailabilities($tour->bokun_id, $start, $end, $liveTimeout);
                $fetchMs = (int) ((microtime(true) - $started) * 1000);

                if ($persistCatalogToDb && $this->shouldPersistCatalog($tour)) {
                    $persistStarted = microtime(true);
                    try {
                        $activity = $client->getActivity((int) $tour->bokun_id);
                        app(BokunTourSyncService::class)->persistTourCatalogFromAvailabilityFetch(
                            $tour->fresh(),
                            $activity,
                            $raw,
                            $start,
                            $end,
                            $client,
                        );
                    } catch (\Throwable $e) {
                        Log::warning('[bokun-availability] catalog persist failed', [
                            'tour_id' => $tour->id,
                            'bokun_id' => $tour->bokun_id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                    Log::info('[bokun-availability] catalog persist', [
                        'tour_id' => $tour->id,
                        'elapsed_ms' => (int) ((microtime(true) - $persistStarted) * 1000),
                    ]);
                }

                $data = $this->normalize($tour, $raw, $start, $end);

                if ($isTransfer) {
                    $this->persistTransferAvailabilityWindow($tour, $raw, $start, $end);
                }

                Log::info('[bokun-availability] fetched', [
                    'tour_id' => $tour->id,
                    'bokun_id' => $tour->bokun_id,
                    'start' => $start,
                    'end' => $end,
                    'date_count' => count($data['dates'] ?? []),
                    'slot_count' => count($data['slots'] ?? []),
                    'bokun_fetch_ms' => $fetchMs,
                    'total_ms' => (int) ((microtime(true) - $started) * 1000),
                    'source' => 'live',
                ]);

                Cache::put($cacheKey, $data, $ttl);
            } catch (\Throwable $e) {
                Log::warning('[bokun-availability] live fetch failed', [
                    'tour_id' => $tour->id,
                    'bokun_id' => $tour->bokun_id,
                    'transfer' => $isTransfer,
                    'error' => $e->getMessage(),
                    'elapsed_ms' => (int) ((microtime(true) - $started) * 1000),
                ]);

                if (! $isTransfer) {
                    throw $e;
                }

                $data = [
                    'from_bokun' => true,
                    'booking_type' => $tour->bokun_booking_type,
                    'start' => $start,
                    'end' => $end,
                    'dates' => [],
                    'slots' => [],
                ];
            }
        }

        if (! $includeTransfers) {
            return $data;
        }

        return [
            ...$data,
            'transfers' => $isTransfer
                ? $this->transfersFromStoredLocations($tour)
                : $this->safeTransfersForTour($tour),
        ];
    }

    /**
     * @return list<string>
     */
    public function bookableDatesForTour(Tour $tour, string $start, string $end): array
    {
        $payload = $this->forTour($tour, $start, $end, false, false);

        return array_values($payload['dates'] ?? []);
    }

    public function transfersForTour(Tour $tour): array
    {
        if (BokunTransferCategorySupport::tourIsTransfer($tour)) {
            return $this->transfersFromStoredLocations($tour);
        }

        return $this->safeTransfersForTour($tour);
    }

    /**
     * @param  list<array<string, mixed>>  $raw
     * @return array{dates: list<string>, slots: list<array<string, mixed>>}
     */
    public function normalizeRawAvailabilities(Tour $tour, array $raw, string $start, string $end): array
    {
        $normalized = $this->normalize($tour, $raw, $start, $end);

        return [
            'dates' => $normalized['dates'] ?? [],
            'slots' => $normalized['slots'] ?? [],
        ];
    }

    /**
     * Live Bókun availability for booking validation (no long-lived cache).
     *
     * @return array{dates: list<string>, slots: list<array<string, mixed>>}
     */
    public function fetchLiveNormalized(Tour $tour, string $date): array
    {
        if (! $tour->isFromBokun()) {
            return ['dates' => [], 'slots' => []];
        }

        if (! BokunAccount::hasApiAccessForTour($tour)) {
            throw new BokunException('Bókun is not connected.');
        }

        $client = BokunAccount::apiClientForTour($tour);
        $raw = $client->getAvailabilities($tour->bokun_id, $date, $date);

        return $this->normalizeRawAvailabilities($tour, $raw, $date, $date);
    }

    private function emptyTransfers(): array
    {
        return [
            'pickup' => ['required' => false, 'places' => [], 'by_rate' => []],
            'dropoff' => ['required' => false, 'places' => []],
        ];
    }

    private function safeTransfersForTour(Tour $tour): array
    {
        try {
            return $this->loadTransfersForTour($tour);
        } catch (\Throwable) {
            return $this->emptyTransfers();
        }
    }

    private function loadTransfersForTour(Tour $tour): array
    {
        if (! $tour->isFromBokun()) {
            return ['pickup' => ['required' => false, 'places' => []], 'dropoff' => ['required' => false, 'places' => []]];
        }

        if (! BokunAccount::hasApiAccessForTour($tour)) {
            return ['pickup' => ['required' => false, 'places' => []], 'dropoff' => ['required' => false, 'places' => []]];
        }

        $accountId = (int) (BokunAccount::resolveForTour($tour)?->id ?? 0);

        return Cache::remember('bokun-transfers:v3:'.$tour->id.':'.$accountId, 600, function () use ($tour) {
            $client = BokunAccount::apiClientForTour($tour);
            $places = $client->getPickupPlaces($tour->bokun_id);
            $activity = $client->getActivity($tour->bokun_id);
            $byRate = [];

            foreach ($activity['rates'] ?? [] as $rate) {
                $rateId = (int) ($rate['id'] ?? 0);
                if ($rateId < 1) {
                    continue;
                }

                $byRate[(string) $rateId] = [
                    'pickup' => strtoupper((string) ($rate['pickupSelectionType'] ?? 'UNAVAILABLE')),
                    'dropoff' => strtoupper((string) ($rate['dropoffSelectionType'] ?? 'UNAVAILABLE')),
                ];
            }

            $pickupPlaces = $this->mapTransferPlaces($places['pickupPlaces'] ?? []);
            $dropoffPlaces = $this->mapTransferPlaces($places['dropoffPlaces'] ?? []);
            [$pickupPlaces, $dropoffPlaces] = $this->mergeStoredTransferPlaces(
                $tour,
                $pickupPlaces,
                $dropoffPlaces,
            );

            return [
                'pickup' => [
                    'required' => collect($byRate)->contains(fn ($row) => ($row['pickup'] ?? '') === 'PRESELECTED'),
                    'custom_allowed' => (bool) ($activity['customPickupAllowed'] ?? false),
                    'by_rate' => $byRate,
                    'places' => $pickupPlaces,
                ],
                'dropoff' => [
                    'required' => collect($byRate)->contains(fn ($row) => ($row['dropoff'] ?? '') === 'PRESELECTED'),
                    'custom_allowed' => (bool) ($activity['customDropoffAllowed'] ?? false),
                    'places' => $dropoffPlaces,
                ],
            ];
        });
    }

    /**
     * Pickup/dropoff for transfer products from synced DB — no Bókun HTTP.
     *
     * @return array<string, mixed>
     */
    private function transfersFromStoredLocations(Tour $tour): array
    {
        return Cache::remember('bokun-transfers-db:v2:'.$tour->id, 600, function () use ($tour) {
            [$pickupPlaces, $dropoffPlaces] = $this->mergeStoredTransferPlaces($tour, [], []);
            $hasPickup = $pickupPlaces !== [];
            $hasDropoff = $dropoffPlaces !== [];

            if (! $tour->relationLoaded('options')) {
                $tour->load(['options' => fn ($query) => $query->orderBy('id')]);
            }

            $rateIds = [];
            foreach ($tour->options as $option) {
                $rateId = (int) ($option->bokun_rate_id ?? 0);
                if ($rateId > 0) {
                    $rateIds[$rateId] = $rateId;
                }
            }

            if ($rateIds === []) {
                $slotRateIds = BokunTransferAvailabilitySlot::query()
                    ->where('tour_id', $tour->id)
                    ->where('is_active', true)
                    ->whereNotNull('bokun_rate_id')
                    ->distinct()
                    ->pluck('bokun_rate_id');
                foreach ($slotRateIds as $rateId) {
                    $rateId = (int) $rateId;
                    if ($rateId > 0) {
                        $rateIds[$rateId] = $rateId;
                    }
                }
            }

            $byRate = [];
            foreach ($rateIds as $rateId) {
                $byRate[(string) $rateId] = [
                    'pickup' => $hasPickup ? 'PRESELECTED' : 'UNAVAILABLE',
                    'dropoff' => $hasDropoff ? 'PRESELECTED' : 'UNAVAILABLE',
                ];
            }

            return [
                'pickup' => [
                    'required' => $hasPickup,
                    'custom_allowed' => false,
                    'by_rate' => $byRate,
                    'places' => $pickupPlaces,
                ],
                'dropoff' => [
                    'required' => $hasDropoff,
                    'custom_allowed' => false,
                    'places' => $dropoffPlaces,
                ],
            ];
        });
    }

    /**
     * @return array<string, mixed>|null
     */
    private function availabilityFromTransferStorage(Tour $tour, string $start, string $end): ?array
    {
        $slotRows = BokunTransferAvailabilitySlot::query()
            ->where('tour_id', $tour->id)
            ->where('travel_date', '>=', $start)
            ->where('travel_date', '<=', $end)
            ->where('is_active', true)
            ->where('sold_out', false)
            ->orderBy('travel_date')
            ->orderBy('start_time')
            ->get();

        $indexDates = BokunTourAvailableDate::query()
            ->where('tour_id', $tour->id)
            ->where('date', '>=', $start)
            ->where('date', '<=', $end)
            ->orderBy('date')
            ->pluck('date')
            ->map(fn ($d) => $d instanceof \DateTimeInterface ? $d->format('Y-m-d') : substr((string) $d, 0, 10))
            ->all();

        if ($slotRows->isEmpty() && $indexDates === []) {
            return null;
        }

        $dates = [];
        foreach ($indexDates as $day) {
            if (BokunPublicBookingHorizon::isBookableDay($day)) {
                $dates[$day] = $day;
            }
        }

        $grouped = [];

        foreach ($slotRows as $row) {
            $date = $row->travel_date instanceof \DateTimeInterface
                ? $row->travel_date->format('Y-m-d')
                : substr((string) $row->travel_date, 0, 10);

            if (! BokunPublicBookingHorizon::isBookableDay($date) || $date < $start || $date > $end) {
                continue;
            }

            $dates[$date] = $date;
            $timeId = (int) ($row->start_time_id ?? 0);
            $key = $date.'|'.$timeId.'|'.(string) ($row->start_time ?? '');

            if (! isset($grouped[$key])) {
                $grouped[$key] = [
                    'date' => $date,
                    'start_time' => $row->start_time,
                    'start_time_id' => $timeId > 0 ? $timeId : null,
                    'sold_out' => false,
                    'unlimited' => (bool) $row->unlimited,
                    'availability_count' => $row->unlimited ? null : $row->availability_count,
                    'min_participants' => 1,
                    'min_participants_to_book_now' => 1,
                    'default_rate_id' => $row->bokun_rate_id ? (int) $row->bokun_rate_id : null,
                    'prices' => [],
                    'currency' => CheckoutCurrency::code(),
                ];
            }

            $rateId = (int) ($row->bokun_rate_id ?? 0);
            if ($rateId < 1) {
                continue;
            }

            $adult = (int) ($row->price_cents ?? 0);
            $child = $row->child_price_cents !== null ? (int) $row->child_price_cents : $adult;
            $grouped[$key]['prices'][$rateId] = [
                'adult' => round($adult / 100, 2),
                'child' => round($child / 100, 2),
                'adult_cents' => $adult,
                'child_cents' => $child,
                'categories' => [],
                'by_id' => [],
                'currency' => CheckoutCurrency::code(),
            ];
        }

        $slots = array_values($grouped);
        $dateList = array_values($dates);
        sort($dateList);

        Log::info('[bokun-availability] transfer storage', [
            'tour_id' => $tour->id,
            'date_count' => count($dateList),
            'slot_count' => count($slots),
            'start' => $start,
            'end' => $end,
        ]);

        return [
            'from_bokun' => true,
            'booking_type' => $tour->bokun_booking_type,
            'start' => $start,
            'end' => $end,
            'dates' => $dateList,
            'slots' => $slots,
            'source' => 'db',
        ];
    }

    /**
     * @param  list<array{id: int, title: string, address: string|null}>  $pickupPlaces
     * @param  list<array{id: int, title: string, address: string|null}>  $dropoffPlaces
     * @return array{0: list<array{id: int, title: string, address: string|null}>, 1: list<array{id: int, title: string, address: string|null}>}
     */
    private function mergeStoredTransferPlaces(Tour $tour, array $pickupPlaces, array $dropoffPlaces): array
    {
        $seenPickup = collect($pickupPlaces)->pluck('id')->filter()->map(fn ($id) => (int) $id)->all();
        $seenDropoff = collect($dropoffPlaces)->pluck('id')->filter()->map(fn ($id) => (int) $id)->all();

        $rows = BokunTourLocation::query()
            ->where('tour_id', $tour->id)
            ->where('is_active', true)
            ->get();

        foreach ($rows as $row) {
            $placeId = (int) ($row->bokun_pickup_place_id ?? 0);
            if ($placeId < 1) {
                continue;
            }

            $mapped = [
                'id' => $placeId,
                'title' => (string) ($row->title ?: $row->location ?: ('Place '.$placeId)),
                'address' => $row->address ?: $row->location,
            ];

            $type = strtolower((string) ($row->place_type ?? 'pickup'));
            if ($type === 'dropoff') {
                if (! in_array($placeId, $seenDropoff, true)) {
                    $dropoffPlaces[] = $mapped;
                    $seenDropoff[] = $placeId;
                }
            } elseif (! in_array($placeId, $seenPickup, true)) {
                $pickupPlaces[] = $mapped;
                $seenPickup[] = $placeId;
            }
        }

        return [$pickupPlaces, $dropoffPlaces];
    }

    private function mapTransferPlaces(array $places): array
    {
        return collect($places)
            ->map(function ($place) {
                $id = (int) ($place['id'] ?? $place['placeId'] ?? 0);
                if ($id < 1) {
                    return null;
                }

                $location = $place['location'] ?? [];

                return [
                    'id' => $id,
                    'title' => $place['title'] ?? $place['name'] ?? ('Place '.$id),
                    'address' => $location['wholeAddress'] ?? $location['address'] ?? null,
                ];
            })
            ->filter()
            ->values()
            ->all();
    }

    /**
     * Bókun uses different startTimeId values per rate for the same clock time.
     *
     * @param  array<int, int>  $allowedStartTimeIds
     */
    /**
     * Match a shopper-selected clock time (e.g. 06:00) to a Bókun startTimeId on the chosen date.
     *
     * @param  array<int, int>  $allowedStartTimeIds
     */
    public function resolveStartTimeIdFromClockTime(
        array $availability,
        string $date,
        string $clockTime,
        array $allowedStartTimeIds = [],
        ?int $rateId = null,
    ): ?int {
        $needle = $this->normalizeClockTime($clockTime);
        if ($needle === null) {
            return null;
        }

        $slots = collect($availability['slots'] ?? [])
            ->filter(fn ($slot) => ($slot['date'] ?? null) === $date);

        $match = $slots->first(function ($slot) use ($needle, $allowedStartTimeIds, $rateId) {
            $timeId = (int) ($slot['start_time_id'] ?? 0);
            if ($timeId < 1) {
                return false;
            }

            if ($allowedStartTimeIds !== [] && ! in_array($timeId, $allowedStartTimeIds, true)) {
                return false;
            }

            if ($rateId) {
                $prices = $slot['prices'] ?? [];
                if (empty($prices[$rateId]) && empty($prices[(string) $rateId])) {
                    return false;
                }
            }

            return $this->normalizeClockTime((string) ($slot['start_time'] ?? '')) === $needle;
        });

        return $match ? (int) $match['start_time_id'] : null;
    }

    public function resolveStartTimeIdForOption(
        array $availability,
        string $date,
        ?int $startTimeId,
        array $allowedStartTimeIds,
    ): ?int {
        if (! $startTimeId || $allowedStartTimeIds === []) {
            return $startTimeId;
        }

        if (in_array($startTimeId, $allowedStartTimeIds, true)) {
            return $startTimeId;
        }

        $slots = collect($availability['slots'] ?? [])
            ->filter(fn ($slot) => ($slot['date'] ?? null) === $date);

        $timeLabel = $slots->firstWhere('start_time_id', $startTimeId)['start_time'] ?? null;

        if ($timeLabel) {
            $match = $slots->first(fn ($slot) => ($slot['start_time'] ?? null) === $timeLabel
                && in_array((int) ($slot['start_time_id'] ?? 0), $allowedStartTimeIds, true));

            if ($match) {
                return (int) $match['start_time_id'];
            }
        }

        return $allowedStartTimeIds[0] ?? $startTimeId;
    }

    public function findSlot(array $availability, string $date, ?int $startTimeId, int $guests): array
    {
        $slots = collect($availability['slots'] ?? [])
            ->filter(fn ($slot) => ($slot['date'] ?? null) === $date)
            ->values();

        if ($startTimeId) {
            $slots = $slots->where('start_time_id', $startTimeId)->values();
        }

        $slot = $slots->first(fn ($item) => empty($item['sold_out']));

        if (! $slot) {
            throw new BokunException('The selected date or time is no longer available.');
        }

        if (empty($slot['unlimited']) && isset($slot['availability_count']) && (int) $slot['availability_count'] < $guests) {
            throw new BokunException('Not enough seats left for the selected departure.');
        }

        $minGuests = max(1, (int) ($slot['min_participants_to_book_now'] ?? $slot['min_participants'] ?? 1));
        if ($guests < $minGuests) {
            throw new BokunException(
                $minGuests === 1
                    ? 'At least one guest is required.'
                    : 'This departure requires at least '.$minGuests.' guests.'
            );
        }

        return $slot;
    }

    /**
     * @return array<string, int>
     */
    public function categoryPriceCents(TourOption $option, array $availability, string $date, ?int $startTimeId = null): array
    {
        $slots = collect($availability['slots'] ?? [])
            ->filter(fn ($slot) => ($slot['date'] ?? null) === $date)
            ->values();

        $slot = null;
        if ($startTimeId) {
            $slot = $slots->firstWhere('start_time_id', $startTimeId);
        }

        $rateId = $option->bokun_rate_id;
        $slot ??= $slots->first(function ($item) use ($rateId) {
            return $rateId && (($item['prices'][$rateId] ?? null) || ($item['prices'][(string) $rateId] ?? null));
        });
        $slot ??= $slots->first();

        if (! is_array($slot)) {
            return [];
        }

        $prices = $slot['prices'][$rateId] ?? $slot['prices'][(string) $rateId] ?? null;
        if (! is_array($prices)) {
            return [];
        }

        $map = [];
        foreach ($prices['by_id'] ?? [] as $id => $row) {
            $cents = (int) ($row['price_cents'] ?? 0);
            if ($cents > 0) {
                $map[(string) $id] = $cents;
            }
        }

        if (! empty($prices['adult_cents'])) {
            $map['_default'] = (int) $prices['adult_cents'];
        }

        return $map;
    }

    private function normalize(Tour $tour, array $raw, string $start, string $end): array
    {
        $adultCategoryId = $tour->adultPricingCategoryId();
        $childCategoryId = $tour->childPricingCategoryId();
        $slots = [];
        $dates = [];

        foreach ($raw as $item) {
            if (! is_array($item) || ! empty($item['unavailable'])) {
                continue;
            }

            $date = $this->toDateString($item['date'] ?? $item['localizedDate'] ?? null);
            if (! $date) {
                continue;
            }

            $soldOut = (bool) ($item['soldOut'] ?? false);
            $unlimited = (bool) ($item['unlimitedAvailability'] ?? false);
            $count = (int) ($item['availabilityCount'] ?? 0);
            $minParticipants = max(1, (int) ($item['minParticipants'] ?? 1));
            $minToBookNow = max(1, (int) ($item['minParticipantsToBookNow'] ?? $minParticipants));

            if ($soldOut || (! $unlimited && $count < 1)) {
                continue;
            }

            $dates[$date] = $date;
            $prices = $this->mapPrices($item, CheckoutCurrency::code(), $adultCategoryId, $childCategoryId, $tour);

            $slots[] = [
                'date' => $date,
                'start_time' => $item['startTime'] ?? null,
                'start_time_id' => isset($item['startTimeId']) ? (int) $item['startTimeId'] : null,
                'sold_out' => false,
                'unlimited' => $unlimited,
                'availability_count' => $unlimited ? null : $count,
                'min_participants' => $minParticipants,
                'min_participants_to_book_now' => $minToBookNow,
                'default_rate_id' => isset($item['defaultRateId']) ? (int) $item['defaultRateId'] : null,
                'prices' => $prices,
                'currency' => CheckoutCurrency::code(),
            ];
        }

        return [
            'from_bokun' => true,
            'booking_type' => $tour->bokun_booking_type,
            'start' => $start,
            'end' => $end,
            'dates' => array_values($dates),
            'slots' => $slots,
        ];
    }

    private function mapPrices(array $item, string $currency, ?int $adultCategoryId, ?int $childCategoryId, Tour $tour): array
    {
        $mapped = [];
        $titles = collect($tour->publicPricingCategories())
            ->mapWithKeys(fn ($category) => [(string) $category['id'] => $category['title'] ?? 'Guest']);

        foreach ($item['pricesByRate'] ?? [] as $ratePrice) {
            $rateId = (int) ($ratePrice['activityRateId'] ?? $ratePrice['rateId'] ?? 0);
            if ($rateId < 1) {
                continue;
            }

            $byCategory = [];
            foreach ($ratePrice['pricePerCategoryUnit'] ?? [] as $unit) {
                $categoryId = (int) ($unit['id'] ?? 0);
                if ($categoryId < 1) {
                    continue;
                }

                $amount = $unit['amount']['amount'] ?? $unit['amount'] ?? 0;
                $cents = BokunMoney::toCents($amount, $currency);
                $byCategory[$categoryId] = [
                    'id' => $categoryId,
                    'title' => $titles->get((string) $categoryId) ?? ($unit['title'] ?? $unit['name'] ?? null),
                    'price' => round($cents / 100, 2),
                    'price_cents' => $cents,
                ];
            }

            $adult = $adultCategoryId && isset($byCategory[$adultCategoryId])
                ? $byCategory[$adultCategoryId]['price_cents']
                : ((array_values($byCategory)[0]['price_cents'] ?? 0));
            $child = $childCategoryId && isset($byCategory[$childCategoryId])
                ? $byCategory[$childCategoryId]['price_cents']
                : $adult;

            if (! $byCategory && isset($ratePrice['pricePerBooking']['amount'])) {
                $adult = BokunMoney::toCents($ratePrice['pricePerBooking']['amount'], $currency);
                $child = $adult;
            }

            $mapped[$rateId] = [
                'adult' => round($adult / 100, 2),
                'child' => round($child / 100, 2),
                'adult_cents' => $adult,
                'child_cents' => $child,
                'categories' => array_values($byCategory),
                'by_id' => $byCategory,
                'currency' => $currency,
            ];
        }

        return $mapped;
    }

    private function toDateString(mixed $value): ?string
    {
        if (is_numeric($value)) {
            $ts = (int) $value;
            if ($ts > 10_000_000_000) {
                return Carbon::createFromTimestampMs($ts)->toDateString();
            }

            return Carbon::createFromTimestamp($ts)->toDateString();
        }

        if (is_string($value) && preg_match('/^(\d{4}-\d{2}-\d{2})/', $value, $matches)) {
            return $matches[1];
        }

        return null;
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function clampAvailabilityWindow(string $start, string $end): array
    {
        $maxDays = max(14, (int) config('services.bokun.booking_calendar_days', 90));

        try {
            $startDate = Carbon::parse($start)->startOfDay();
            $endDate = Carbon::parse($end)->startOfDay();
        } catch (\Throwable) {
            return [$start, $end];
        }

        if ($endDate->lt($startDate)) {
            $endDate = $startDate->copy();
        }

        $maxEnd = $startDate->copy()->addDays($maxDays);
        if ($endDate->gt($maxEnd)) {
            $endDate = $maxEnd;
        }

        return [$startDate->toDateString(), $endDate->toDateString()];
    }

    private function normalizeClockTime(string $value): ?string
    {
        $value = trim($value);
        if ($value === '') {
            return null;
        }

        if (preg_match('/^(\d{1,2}):(\d{2})/', $value, $matches)) {
            return sprintf('%02d:%02d', (int) $matches[1], (int) $matches[2]);
        }

        return null;
    }

    private function shouldPersistCatalog(Tour $tour): bool
    {
        return Cache::add('bokun-availability-persist:v1:'.$tour->id, 1, 1800);
    }

    /**
     * Serve DB dates immediately, then refresh from Bókun after the HTTP response.
     */
    private function queueTransferAvailabilityRefresh(Tour $tour, string $start, string $end): void
    {
        $ttl = max(120, (int) config('services.bokun.availability_cache_seconds', 300));
        if (! Cache::add('bokun-transfer-refresh:v1:'.$tour->id, 1, $ttl)) {
            return;
        }

        if (! BokunAccount::hasApiAccessForTour($tour)) {
            return;
        }

        RefreshBokunTransferAvailabilityJob::dispatch($tour->id, $start, $end)->afterResponse();
    }

    /**
     * @param  list<array<string, mixed>>  $raw
     */
    private function persistTransferAvailabilityWindow(Tour $tour, array $raw, string $start, string $end): void
    {
        try {
            app(BokunTransferAvailabilitySync::class)->syncTour(
                $tour,
                (int) $tour->bokun_id,
                $raw,
                $start,
                $end,
            );
        } catch (\Throwable $e) {
            Log::warning('[bokun-availability] transfer window persist failed', [
                'tour_id' => $tour->id,
                'bokun_id' => $tour->bokun_id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
