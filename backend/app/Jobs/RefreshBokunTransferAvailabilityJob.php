<?php

namespace App\Jobs;

use App\Models\BokunAccount;
use App\Models\Tour;
use App\Support\BokunTransferAvailabilitySync;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class RefreshBokunTransferAvailabilityJob
{
    use Queueable;

    public function __construct(
        public int $tourId,
        public string $start,
        public string $end,
    ) {}

    public function handle(BokunTransferAvailabilitySync $sync): void
    {
        $tour = Tour::query()->find($this->tourId);
        if (! $tour?->isFromBokun()) {
            return;
        }

        if (! BokunAccount::hasApiAccessForTour($tour)) {
            return;
        }

        try {
            $raw = BokunAccount::apiClientForTour($tour)->getAvailabilities(
                $tour->bokun_id,
                $this->start,
                $this->end,
                20,
            );
            $sync->syncTour($tour, (int) $tour->bokun_id, $raw, $this->start, $this->end);
        } catch (Throwable $e) {
            Log::warning('[bokun-availability] background transfer refresh failed', [
                'tour_id' => $tour->id,
                'bokun_id' => $tour->bokun_id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
