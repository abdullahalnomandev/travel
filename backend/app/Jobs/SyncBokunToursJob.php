<?php

namespace App\Jobs;

use App\Models\BokunSyncRun;
use App\Services\Bokun\BokunSyncManager;
use App\Services\Bokun\BokunTourSyncService;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class SyncBokunToursJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 1800;

    public int $uniqueFor = 1800;

    public bool $failOnTimeout = true;

    public function __construct(
        public ?int $runId = null,
        public bool $withLivePrices = true,
    ) {}

    public function uniqueId(): string
    {
        return 'bokun-sync-platform';
    }

    public function handle(BokunTourSyncService $sync, BokunSyncManager $manager): void
    {
        set_time_limit(0);

        $run = $this->runId ? BokunSyncRun::query()->find($this->runId) : null;

        if ($run && $run->isFinished()) {
            Log::info('[bokun-sync] Job skipped: run already finished', ['run_id' => $run->id]);

            return;
        }

        Log::info('[bokun-sync] Job started', [
            'run_id' => $run?->id,
            'with_live_prices' => $this->withLivePrices,
        ]);

        if ($run) {
            if ($run->stopRequested()) {
                $manager->markStopped($run);

                return;
            }

            $manager->markRunning($run);
            $run->refresh();
        }

        try {
            $result = $sync->syncPlatform($this->withLivePrices, $run);

            if ($run) {
                $run->refresh();
                $result['stopped'] || $run->stopRequested()
                    ? $manager->markStopped($run)
                    : $manager->markCompleted($run);
            }
        } catch (Throwable $e) {
            Log::error('[bokun-sync] Job failed', [
                'run_id' => $run?->id,
                'error' => $e->getMessage(),
            ]);

            if ($run) {
                $manager->markFailed($run, $e->getMessage() ?: 'Bókun sync failed.');
            }

            $sync->markFailed($e->getMessage() ?: 'Bókun sync failed.');

            throw $e;
        }
    }
}
