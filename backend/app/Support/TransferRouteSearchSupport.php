<?php

namespace App\Support;

use App\Models\BokunTourAvailableDate;
use App\Models\BokunTourLocation;
use App\Models\BokunTransferAvailabilitySlot;
use App\Models\Tour;
use App\Services\Bokun\BokunAvailabilityService;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Concurrency;
use Illuminate\Support\Facades\Log;

final class TransferRouteSearchSupport
{
    public const PLACE_PICKUP = 'pickup';

    public const PLACE_DROPOFF = 'dropoff';

    /**
     * Distinct pickup labels for published transfer tours.
     *
     * @return list<string>
     */
    public static function fromLocations(): array
    {
        $pickups = self::distinctLocationLabels(self::PLACE_PICKUP);
        $dropoffOnly = self::dropoffOnlyLabels();

        return array_values(array_filter(
            $pickups,
            fn (string $pickup) => ! self::locationEqualsAny($pickup, $dropoffOnly),
        ));
    }

    /**
     * Labels that exist as drop-off but not as pickup on any published transfer.
     *
     * @return list<string>
     */
    public static function dropoffOnlyLabels(): array
    {
        $pickups = self::distinctLocationLabels(self::PLACE_PICKUP);
        $dropoffs = self::distinctLocationLabels(self::PLACE_DROPOFF);

        return array_values(array_filter(
            $dropoffs,
            fn (string $dropoff) => ! self::locationEqualsAny($dropoff, $pickups),
        ));
    }

    public static function isDropoffOnlyLabel(string $label): bool
    {
        return self::locationEqualsAny($label, self::dropoffOnlyLabels());
    }

    /**
     * Published transfer tours that have the given pickup label (dash/case insensitive).
     *
     * @return list<int>
     */
    public static function publishedTourIdsWithPickupLabel(string $label): array
    {
        return self::tourIdsWithPlace(self::PLACE_PICKUP, $label);
    }

    /**
     * Drop-off labels reachable from a selected pickup label.
     *
     * @return list<string>
     */
    public static function toLocationsForFrom(string $from, ?string $onDate = null): array
    {
        $from = trim($from);
        if ($from === '') {
            return [];
        }

        if (self::isDropoffOnlyLabel($from)) {
            return [];
        }

        $tourIds = self::tourIdsWithPlace(self::PLACE_PICKUP, $from);
        if ($onDate !== null && $onDate !== '') {
            $tourIds = self::filterTourIdsWithDate($tourIds, $onDate);
        }
        if ($tourIds === []) {
            return [];
        }

        $dropoffs = BokunTourLocation::query()
            ->whereIn('tour_id', $tourIds)
            ->where('place_type', self::PLACE_DROPOFF)
            ->where('is_active', true)
            ->orderBy('location')
            ->distinct()
            ->pluck('location')
            ->filter(fn ($loc) => is_string($loc) && trim($loc) !== '')
            ->values()
            ->all();

        return $dropoffs;
    }

    /**
     * Tours that support outbound From → To on the same activity.
     *
     * @return list<int>
     */
    public static function outboundTourIds(string $from, string $to): array
    {
        return self::tourIdsForRoute($from, $to);
    }

    /**
     * Tours that support return To → From (reverse direction).
     *
     * @return list<int>
     */
    public static function returnTourIds(string $from, string $to): array
    {
        return self::tourIdsForRoute($to, $from);
    }

    /**
     * @param  list<int>  $tourIds
     * @return list<string>
     */
    public static function availableDatesForTours(array $tourIds, ?string $minDate = null): array
    {
        if ($tourIds === []) {
            return [];
        }

        $today = now()->toDateString();
        $min = $minDate && $minDate > $today ? $minDate : $today;
        $max = BokunPublicBookingHorizon::maxDateString();

        return BokunTourAvailableDate::query()
            ->whereIn('tour_id', $tourIds)
            ->where('date', '>=', $min)
            ->where('date', '<=', $max)
            ->orderBy('date')
            ->distinct()
            ->pluck('date')
            ->map(fn ($d) => $d instanceof \DateTimeInterface ? $d->format('Y-m-d') : (string) $d)
            ->values()
            ->all();
    }

    /**
     * Bookable calendar days for a route (local DB first; parallel Bókun only when DB is empty).
     *
     * @param  list<int>  $tourIds
     * @return list<string>
     */
    public static function bookableDatesForToursFromStorage(array $tourIds, ?string $minDate = null): array
    {
        if ($tourIds === []) {
            return [];
        }

        $fromIndex = self::availableDatesForTours($tourIds, $minDate);

        $today = now()->toDateString();
        $min = $minDate && $minDate > $today ? $minDate : $today;
        $max = BokunPublicBookingHorizon::maxDateString();

        $fromSlots = BokunTransferAvailabilitySlot::query()
            ->whereIn('tour_id', $tourIds)
            ->where('travel_date', '>=', $min)
            ->where('travel_date', '<=', $max)
            ->where('is_active', true)
            ->where('sold_out', false)
            ->distinct()
            ->orderBy('travel_date')
            ->pluck('travel_date')
            ->map(fn ($d) => $d instanceof \DateTimeInterface ? $d->format('Y-m-d') : substr((string) $d, 0, 10))
            ->all();

        $merged = [];
        foreach (array_merge($fromIndex, $fromSlots) as $day) {
            $day = substr((string) $day, 0, 10);
            if ($day >= $min && $day <= $max && BokunPublicBookingHorizon::isBookableDay($day)) {
                $merged[$day] = true;
            }
        }

        $dates = array_keys($merged);
        sort($dates);

        return array_values($dates);
    }

    /**
     * @param  list<int>  $tourIds
     * @return list<string>
     */
    public static function liveBookableDatesForRouteTours(
        array $tourIds,
        ?string $minDate,
        BokunAvailabilityService $availability,
    ): array {
        if ($tourIds === []) {
            return [];
        }

        $stored = self::bookableDatesForToursFromStorage($tourIds, $minDate);
        if ($stored !== []) {
            return $stored;
        }

        $today = now()->toDateString();
        $min = $minDate && $minDate > $today ? $minDate : $today;
        $liveDays = max(7, (int) config('services.bokun.transfer_route_live_days', 35));
        $maxHorizon = BokunPublicBookingHorizon::maxDateString();
        $max = min($maxHorizon, Carbon::parse($min)->addDays($liveDays)->toDateString());

        $tours = Tour::query()
            ->whereIn('id', $tourIds)
            ->published()
            ->get();

        $merged = [];
        $bokunTours = [];

        foreach ($tours as $tour) {
            if (! $tour->isFromBokun()) {
                foreach (self::availableDatesForTours([$tour->id], $minDate) as $day) {
                    $merged[$day] = true;
                }

                continue;
            }

            $bokunTours[] = $tour;
        }

        if ($bokunTours === []) {
            $dates = array_keys($merged);
            sort($dates);

            return array_values($dates);
        }

        $started = microtime(true);
        $tasks = [];
        foreach ($bokunTours as $tour) {
            $tasks['tour_'.$tour->id] = function () use ($availability, $tour, $min, $max) {
                try {
                    return $availability->bookableDatesForTour($tour, $min, $max);
                } catch (\Throwable) {
                    return [];
                }
            };
        }

        $results = Concurrency::run($tasks);

        foreach ($results as $days) {
            foreach ($days ?? [] as $date) {
                $day = substr((string) $date, 0, 10);
                if ($day >= $min && BokunPublicBookingHorizon::isBookableDay($day)) {
                    $merged[$day] = true;
                }
            }
        }

        Log::info('[transfer-route-dates] live bokun fallback', [
            'tour_count' => count($bokunTours),
            'min' => $min,
            'max' => $max,
            'date_count' => count($merged),
            'elapsed_ms' => (int) ((microtime(true) - $started) * 1000),
        ]);

        $dates = array_keys($merged);
        sort($dates);

        return array_values($dates);
    }

    /**
     * Lowest adult price (cents) for a route on a date across matching tours.
     *
     * @return array{tour_id: int, price_cents: int, currency: string, bokun_rate_id: int|null, start_time_id: int|null}|null
     */
    public static function bestPriceForRouteOnDate(
        array $tourIds,
        string $date,
        int $guests = 1,
    ): ?array {
        if ($tourIds === []) {
            return null;
        }

        $slot = BokunTransferAvailabilitySlot::query()
            ->whereIn('tour_id', $tourIds)
            ->where('travel_date', $date)
            ->where('is_active', true)
            ->where('sold_out', false)
            ->where(function (Builder $q) use ($guests) {
                $q->where('unlimited', true)
                    ->orWhere('availability_count', '>=', max(1, $guests));
            })
            ->where('price_cents', '>', 0)
            ->orderBy('price_cents')
            ->first();

        if (! $slot) {
            return null;
        }

        return [
            'tour_id' => (int) $slot->tour_id,
            'price_cents' => (int) $slot->price_cents,
            'currency' => (string) $slot->currency,
            'bokun_rate_id' => $slot->bokun_rate_id ? (int) $slot->bokun_rate_id : null,
            'start_time_id' => $slot->start_time_id ? (int) $slot->start_time_id : null,
        ];
    }

    /**
     * @return list<int>
     */
    private static function tourIdsForRoute(string $pickupLabel, string $dropoffLabel): array
    {
        $pickupLabel = trim($pickupLabel);
        $dropoffLabel = trim($dropoffLabel);
        if ($pickupLabel === '' || $dropoffLabel === '') {
            return [];
        }

        $pickupTourIds = self::tourIdsWithPlace(self::PLACE_PICKUP, $pickupLabel);
        if ($pickupTourIds === []) {
            return [];
        }

        $dropoffTourIds = self::tourIdsWithPlace(self::PLACE_DROPOFF, $dropoffLabel);
        if ($dropoffTourIds !== []) {
            return array_values(array_intersect($pickupTourIds, $dropoffTourIds));
        }

        return self::tourIdsWithPickupOnlyRoute($pickupTourIds, $pickupLabel, $dropoffLabel);
    }

    /**
     * When drop-off places were not synced, match drop-off label against other pickup rows on same tour.
     *
     * @param  list<int>  $tourIds
     * @return list<int>
     */
    private static function tourIdsWithPickupOnlyRoute(
        array $tourIds,
        string $pickupLabel,
        string $dropoffLabel,
    ): array {
        $matched = [];

        foreach ($tourIds as $tourId) {
            $labels = BokunTourLocation::query()
                ->where('tour_id', $tourId)
                ->where('is_active', true)
                ->pluck('location');

            $hasPickup = $labels->contains(fn ($loc) => self::locationEquals($loc, $pickupLabel));
            $hasDrop = $labels->contains(fn ($loc) => self::locationEquals($loc, $dropoffLabel));

            if ($hasPickup && $hasDrop && ! self::locationEquals($pickupLabel, $dropoffLabel)) {
                $matched[] = $tourId;
            }
        }

        return $matched;
    }

    /**
     * @return list<int>
     */
    private static function tourIdsWithPlace(string $placeType, string $label): array
    {
        if (self::normalizeLocation($label) === null) {
            return [];
        }

        $publishedIds = TransferBookingFacetsSupport::publishedTransferToursQuery()
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if ($publishedIds === []) {
            return [];
        }

        return BokunTourLocation::query()
            ->whereIn('tour_id', $publishedIds)
            ->where('place_type', $placeType)
            ->where('is_active', true)
            ->get(['tour_id', 'location'])
            ->filter(fn ($row) => self::locationEquals($row->location, $label))
            ->pluck('tour_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    private static function distinctLocationLabels(string $placeType): array
    {
        $publishedIds = TransferBookingFacetsSupport::publishedTransferToursQuery()
            ->pluck('id');

        if ($publishedIds->isEmpty()) {
            return TransferBookingFacetsSupport::locations();
        }

        $fromDb = BokunTourLocation::query()
            ->whereIn('tour_id', $publishedIds)
            ->where('place_type', $placeType)
            ->where('is_active', true)
            ->orderBy('location')
            ->distinct()
            ->pluck('location')
            ->filter(fn ($loc) => is_string($loc) && trim($loc) !== '')
            ->values()
            ->all();

        if ($fromDb !== []) {
            return $fromDb;
        }

        return TransferBookingFacetsSupport::locations();
    }

    /**
     * @param  list<int>  $tourIds
     * @return list<int>
     */
    private static function filterTourIdsWithDate(array $tourIds, string $onDate): array
    {
        if ($tourIds === []) {
            return [];
        }

        $onDate = trim($onDate);
        if ($onDate === '' || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $onDate)) {
            return $tourIds;
        }

        $withDate = BokunTourAvailableDate::query()
            ->whereIn('tour_id', $tourIds)
            ->where('date', $onDate)
            ->distinct()
            ->pluck('tour_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        return array_values(array_intersect($tourIds, $withDate));
    }

    private static function normalizeLocation(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return null;
        }

        $value = str_replace(["\u{2014}", "\u{2013}", '—', '–'], '-', $value);
        $value = preg_replace('/\s+/u', ' ', $value) ?? $value;

        return mb_strtolower($value);
    }

    private static function locationEquals(?string $a, ?string $b): bool
    {
        $na = self::normalizeLocation($a);
        $nb = self::normalizeLocation($b);

        return $na !== null && $nb !== null && $na === $nb;
    }

    /**
     * @param  list<string>  $candidates
     */
    private static function locationEqualsAny(string $label, array $candidates): bool
    {
        foreach ($candidates as $candidate) {
            if (self::locationEquals($label, $candidate)) {
                return true;
            }
        }

        return false;
    }
}
