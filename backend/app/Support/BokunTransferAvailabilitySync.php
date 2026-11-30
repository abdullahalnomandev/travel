<?php

namespace App\Support;

use App\Models\BokunTourAvailableDate;
use App\Models\BokunTransferAvailabilitySlot;
use App\Models\Tour;
use App\Services\Bokun\BokunAvailabilityService;
use App\Support\BokunPublicBookingHorizon;
final class BokunTransferAvailabilitySync
{
    public function __construct(
        private readonly BokunAvailabilityService $availability,
    ) {}

    /**
     * @param  list<array<string, mixed>>  $rawAvailabilities
     */
    public function syncTour(Tour $tour, int $bokunId, array $rawAvailabilities, string $start, string $end): void
    {
        if (! $tour->isFromBokun()) {
            return;
        }

        $normalized = $this->availability->normalizeRawAvailabilities($tour, $rawAvailabilities, $start, $end);
        $now = now();
        $seenKeys = [];

        foreach ($normalized['slots'] ?? [] as $slot) {
            if (! is_array($slot)) {
                continue;
            }

            $date = (string) ($slot['date'] ?? '');
            if ($date === '' || ! BokunPublicBookingHorizon::isBookableDay($date)) {
                continue;
            }

            $prices = is_array($slot['prices'] ?? null) ? $slot['prices'] : [];
            if ($prices === []) {
                continue;
            }

            $startTimeId = isset($slot['start_time_id']) ? (int) $slot['start_time_id'] : 0;
            $startTime = $slot['start_time'] ?? null;
            $currency = (string) ($slot['currency'] ?? 'USD');
            $unlimited = (bool) ($slot['unlimited'] ?? false);
            $count = $slot['availability_count'] ?? null;
            $soldOut = (bool) ($slot['sold_out'] ?? false);

            foreach ($prices as $rateId => $ratePrice) {
                if (! is_array($ratePrice)) {
                    continue;
                }

                $rateIdInt = (int) $rateId;
                if ($rateIdInt < 1) {
                    continue;
                }

                $adultCents = (int) ($ratePrice['adult_cents'] ?? 0);
                if ($adultCents < 1) {
                    continue;
                }

                $childCents = isset($ratePrice['child_cents']) ? (int) $ratePrice['child_cents'] : null;
                $key = $tour->id.'|'.$date.'|'.$startTimeId.'|'.$rateIdInt;
                $seenKeys[$key] = true;

                BokunTransferAvailabilitySlot::query()->updateOrCreate(
                    [
                        'tour_id' => $tour->id,
                        'travel_date' => $date,
                        'start_time_id' => $startTimeId > 0 ? $startTimeId : null,
                        'bokun_rate_id' => $rateIdInt,
                    ],
                    [
                        'bokun_id' => $bokunId,
                        'start_time' => is_string($startTime) ? $startTime : null,
                        'currency' => strtoupper($currency),
                        'price_cents' => $adultCents,
                        'child_price_cents' => $childCents,
                        'availability_count' => $unlimited ? null : (is_int($count) ? $count : (int) $count),
                        'unlimited' => $unlimited,
                        'sold_out' => $soldOut,
                        'is_active' => true,
                        'synced_at' => $now,
                    ],
                );
            }
        }

        $this->pruneSlotsNotInSync($tour, $seenKeys);
        $this->syncDateIndex($tour, $bokunId, $normalized['dates'] ?? []);
    }

    /** Drop all transfer slots and date index when Bókun returns no bookable availability. */
    public function clearTour(Tour $tour): void
    {
        if (! $tour->isFromBokun()) {
            return;
        }

        BokunTransferAvailabilitySlot::query()->where('tour_id', $tour->id)->delete();
        $tour->bokunTourAvailableDates()->delete();
    }

    /**
     * Remove any stored slot not present in the latest Bókun sync (any date, not only the window).
     *
     * @param  array<string, true>  $activeKeys
     */
    private function pruneSlotsNotInSync(Tour $tour, array $activeKeys): void
    {
        $slots = BokunTransferAvailabilitySlot::query()
            ->where('tour_id', $tour->id)
            ->get();

        foreach ($slots as $slot) {
            $rateId = (int) ($slot->bokun_rate_id ?? 0);
            $startId = (int) ($slot->start_time_id ?? 0);
            $date = $slot->travel_date instanceof \DateTimeInterface
                ? $slot->travel_date->format('Y-m-d')
                : (string) $slot->travel_date;
            $key = $tour->id.'|'.$date.'|'.$startId.'|'.$rateId;

            if (! isset($activeKeys[$key])) {
                $slot->delete();
            }
        }
    }

    /**
     * @param  list<string>  $dates
     */
    private function syncDateIndex(Tour $tour, int $bokunId, array $dates): void
    {
        $today = now()->toDateString();
        $future = array_values(array_filter(
            $dates,
            fn ($d) => is_string($d) && BokunPublicBookingHorizon::isBookableDay($d),
        ));

        $tour->bokunTourAvailableDates()->delete();

        foreach ($future as $date) {
            $tour->bokunTourAvailableDates()->create([
                'bokun_id' => $bokunId,
                'date' => $date,
            ]);
        }
    }
}
