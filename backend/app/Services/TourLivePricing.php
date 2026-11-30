<?php

namespace App\Services;

use App\Models\Tour;
use App\Models\TourOption;
use App\Services\Bokun\BokunAvailabilityService;

class TourLivePricing
{
    public function __construct(
        private readonly BokunAvailabilityService $availability,
    ) {}

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, int>
     */
    public function liveCategoryPrices(Tour $tour, TourOption $option, array $validated): array
    {
        if (! $tour->isFromBokun() || empty($validated['tour_date'])) {
            return [];
        }

        try {
            $availability = $this->availability->forTour(
                $tour,
                $validated['tour_date'],
                $validated['tour_date']
            );

            $startTimeId = isset($validated['bokun_start_time_id'])
                ? (int) $validated['bokun_start_time_id']
                : null;

            if (! $startTimeId && ! empty($validated['tour_time'])) {
                $allowed = array_map('intval', $option->bokun_start_time_ids ?? []);
                $rateId = (int) ($option->bokun_rate_id ?? 0);
                $startTimeId = $this->availability->resolveStartTimeIdFromClockTime(
                    $availability,
                    $validated['tour_date'],
                    (string) $validated['tour_time'],
                    $allowed,
                    $rateId > 0 ? $rateId : null,
                );
            }

            return $this->availability->categoryPriceCents(
                $option,
                $availability,
                $validated['tour_date'],
                $startTimeId
            );
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $passengers
     * @param  array<string, mixed>  $validated
     * @return array<int, array<string, mixed>>
     */
    public function pricePassengers(Tour $tour, TourOption $option, array $passengers, array $validated): array
    {
        $liveById = $this->liveCategoryPrices($tour, $option, $validated);

        return array_map(function (array $row) use ($tour, $option, $liveById) {
            $id = (string) ($row['id'] ?? '');
            $cents = (int) ($liveById[$id] ?? $liveById['_default'] ?? 0);

            if ($cents < 1) {
                $cents = $tour->fallbackPriceCentsForCategory($row, $option->price);
            }

            return [
                ...$row,
                'price_cents' => $cents,
                'price' => round($cents / 100, 2),
            ];
        }, $passengers);
    }
}
