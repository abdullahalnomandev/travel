<?php

namespace App\Support;

use App\Models\BokunTourAvailableDate;
use App\Models\BokunTourLocation;
use App\Models\Tour;
use App\Services\Bokun\BokunAvailabilityService;
use Illuminate\Database\Eloquent\Builder;

final class TransferBookingFacetsSupport
{
    /**
     * @return Builder<Tour>
     */
    public static function publishedTransferToursQuery(): Builder
    {
        return BokunTransferCategorySupport::scopeTransfersOnly(
            Tour::query()->published()
        );
    }

    /**
     * Distinct transfer pickup/from locations for the home hero and transport filters.
     *
     * @return list<string>
     */
    public static function locations(?string $onDate = null): array
    {
        $tourIds = self::publishedTransferTourIds($onDate);

        return self::pickupLabelsForTourIds($tourIds);
    }

    /**
     * Bookable calendar dates (Y-m-d) for published transfers.
     *
     * @return list<string>
     */
    public static function availableDates(?string $location = null): array
    {
        $tourIds = self::publishedTransferTourIds(null, $location);

        return self::availableDatesForTourIdsFromDb($tourIds);
    }

    /**
     * @return array{locations: list<string>, dates: list<string>}
     */
    public static function facets(?string $location = null, ?string $date = null): array
    {
        $location = self::normalizeFilter($location);
        $date = self::normalizeDateFilter($date);

        return [
            'locations' => self::locations($date),
            'dates' => self::availableDates($location),
        ];
    }

    /**
     * Live Bókun facets (aligned with tour detail calendars).
     *
     * @return array{locations: list<string>, dates: list<string>}
     */
    public static function facetsLive(
        ?string $location,
        ?string $date,
        BokunAvailabilityService $availability,
    ): array {
        $location = self::normalizeFilter($location);
        $date = self::normalizeDateFilter($date);

        $tourIds = self::publishedTransferTourIds(null, $location);
        if ($tourIds === []) {
            return ['locations' => [], 'dates' => []];
        }

        $tours = self::publishedTransferToursQuery()
            ->whereIn('id', $tourIds)
            ->get();

        $today = now()->toDateString();
        $max = BokunPublicBookingHorizon::maxDateString();

        $datesSet = [];
        $locationTourIds = [];

        foreach ($tours as $tour) {
            $liveDates = self::liveDatesForTour($tour, $today, $max, $availability);
            foreach ($liveDates as $day) {
                $datesSet[$day] = true;
            }

            if ($date !== null) {
                if (in_array($date, $liveDates, true)) {
                    $locationTourIds[] = (int) $tour->id;
                }
            }
        }

        if ($date !== null) {
            $locations = self::pickupLabelsForTourIds($locationTourIds);
        } else {
            $locations = self::pickupLabelsForTourIds($tourIds);
        }

        $dates = array_keys($datesSet);
        sort($dates);

        return [
            'locations' => $locations,
            'dates' => $dates,
        ];
    }

    /**
     * @param  list<int>  $tourIds
     * @return list<string>
     */
    private static function pickupLabelsForTourIds(array $tourIds): array
    {
        if ($tourIds === []) {
            return [];
        }

        return BokunTourLocation::query()
            ->whereIn('tour_id', $tourIds)
            ->where('place_type', TransferRouteSearchSupport::PLACE_PICKUP)
            ->where('is_active', true)
            ->orderBy('location')
            ->distinct()
            ->pluck('location')
            ->values()
            ->all();
    }

    /**
     * @param  list<int>  $tourIds
     * @return list<string>
     */
    private static function availableDatesForTourIdsFromDb(array $tourIds): array
    {
        if ($tourIds === []) {
            return [];
        }

        $today = now()->toDateString();
        $max = BokunPublicBookingHorizon::maxDateString();

        return BokunTourAvailableDate::query()
            ->whereIn('tour_id', $tourIds)
            ->where('date', '>=', $today)
            ->where('date', '<=', $max)
            ->orderBy('date')
            ->distinct()
            ->pluck('date')
            ->map(fn ($date) => $date instanceof \DateTimeInterface ? $date->format('Y-m-d') : (string) $date)
            ->values()
            ->all();
    }

    /**
     * @return list<string>
     */
    private static function liveDatesForTour(
        Tour $tour,
        string $min,
        string $max,
        BokunAvailabilityService $availability,
    ): array {
        $stored = TransferRouteSearchSupport::bookableDatesForToursFromStorage([(int) $tour->id], $min);
        if ($stored !== []) {
            return $stored;
        }

        if (! $tour->isFromBokun()) {
            return self::availableDatesForTourIdsFromDb([(int) $tour->id]);
        }

        try {
            return $availability->bookableDatesForTour($tour, $min, $max);
        } catch (\Throwable) {
            return self::availableDatesForTourIdsFromDb([(int) $tour->id]);
        }
    }

    /**
     * @return list<int>
     */
    private static function publishedTransferTourIds(?string $onDate = null, ?string $location = null): array
    {
        $onDate = self::normalizeDateFilter($onDate);
        $location = self::normalizeFilter($location);

        $query = self::publishedTransferToursQuery()->select('tours.id');

        if ($onDate) {
            $query->whereExists(function ($sub) use ($onDate) {
                $sub->selectRaw('1')
                    ->from('bokun_tour_available_dates as d')
                    ->whereColumn('d.tour_id', 'tours.id')
                    ->where('d.date', $onDate);
            });
        }

        if ($location) {
            $matchingTourIds = TransferRouteSearchSupport::publishedTourIdsWithPickupLabel($location);
            if ($matchingTourIds === []) {
                return [];
            }
            $query->whereIn('tours.id', $matchingTourIds);
        }

        return $query->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    private static function normalizeFilter(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value !== '' ? $value : null;
    }

    private static function normalizeDateFilter(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return null;
        }

        if (preg_match('/^\d{4}-\d{2}-\d{2}/', $value, $matches)) {
            return $matches[0];
        }

        return null;
    }
}
