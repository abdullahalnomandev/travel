<?php

namespace App\Services\Bokun;

use App\Jobs\SyncBokunToursJob;
use App\Models\BokunAccount;
use App\Models\BokunSetting;
use App\Models\BokunSyncRun;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Owns the lifecycle of a platform Bókun sync run: starting, stopping, recovering
 * crashed runs, and reporting the current state.
 */
class BokunSyncManager
{
    public function __construct(private readonly BokunSyncProgressFactory $progressFactory) {}

    public function activeRun(): ?BokunSyncRun
    {
        $run = BokunSyncRun::query()
            ->active()
            ->latest('id')
            ->first();

        if ($run && $run->isStale()) {
            $this->failStale($run);

            return null;
        }

        return $run;
    }

    public function latestRun(): ?BokunSyncRun
    {
        $this->activeRun();

        return BokunSyncRun::query()->latest('id')->first();
    }

    /**
     * @param  list<int>  $accountIds  Active Bókun accounts to sync in order; empty uses the default account.
     * @return array{run: BokunSyncRun, started: bool}
     */
    public function start(User $actor, string $trigger = 'manual', array $accountIds = []): array
    {
        $settings = BokunSetting::singleton();

        if (! $settings->isReady()) {
            throw new BokunException('Enable Bókun and save valid API keys before syncing.');
        }

        if ($accountIds !== []) {
            $accountIds = $this->validateAccountIdsForSync($accountIds);
        }

        $existing = $this->activeRun();

        if ($existing) {
            return ['run' => $existing, 'started' => false];
        }

        $checkpoint = $this->resumeCheckpoint() ?? [];

        if ($accountIds !== []) {
            $checkpoint['account_ids'] = $accountIds;
            $checkpoint['completed_account_ids'] = [];
        }

        try {
            $run = DB::transaction(fn () => BokunSyncRun::query()->create([
                'triggered_by' => $actor->id,
                'trigger' => $trigger,
                'status' => BokunSyncRun::STATUS_QUEUED,
                'current_stage' => BokunSyncRun::STAGE_WAITING,
                'current_operation' => 'Waiting for a worker to pick up the sync',
                'queued_at' => now(),
                'last_heartbeat_at' => now(),
                'checkpoint' => $checkpoint !== [] ? $checkpoint : null,
                'active_sync_lock' => BokunSyncRun::ACTIVE_SYNC_LOCK,
            ]));
        } catch (QueryException $e) {
            if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
                $run = $this->activeRun();

                if ($run) {
                    return ['run' => $run, 'started' => false];
                }
            }

            throw $e;
        }

        $this->progressFactory->for($run)->event(
            'Sync queued.',
            'info',
            BokunSyncRun::STAGE_WAITING,
            ['resuming' => $run->processedIds() !== []],
        );

        $settings->update([
            'last_sync_status' => BokunSetting::SYNC_RUNNING,
            'last_sync_error' => null,
        ]);

        try {
            SyncBokunToursJob::dispatch($run->id);
        } catch (Throwable $e) {
            $this->markFailed($run, 'Unable to start the Bókun sync process.', ['exception' => $e->getMessage()]);

            throw new BokunException('Unable to start the Bókun sync process.');
        }

        return ['run' => $run->fresh(), 'started' => true];
    }

    public function requestStop(BokunSyncRun $run, ?User $actor = null): BokunSyncRun
    {
        if (! $run->isActive()) {
            throw new BokunException('This sync has already finished.');
        }

        if ($run->stopRequested()) {
            return $run;
        }

        $run->update([
            'status' => BokunSyncRun::STATUS_STOPPING,
            'stop_requested_at' => now(),
            'current_operation' => 'Stopping after the current item…',
        ]);

        $this->progressFactory->for($run)->event(
            $actor ? "Stop requested by {$actor->name}." : 'Stop requested.',
            'warning',
            BokunSyncRun::STAGE_FINISHING,
        );

        if ($run->status === BokunSyncRun::STATUS_STOPPING && $run->started_at === null) {
            $this->markStopped($run->fresh());
        }

        return $run->fresh();
    }

    public function markRunning(BokunSyncRun $run): void
    {
        $run->update([
            'status' => BokunSyncRun::STATUS_RUNNING,
            'started_at' => $run->started_at ?? now(),
            'last_heartbeat_at' => now(),
            'current_stage' => BokunSyncRun::STAGE_CONNECTING,
            'current_operation' => 'Connecting to Bókun',
        ]);
    }

    public function markCompleted(BokunSyncRun $run): void
    {
        $this->finalize($run, BokunSyncRun::STATUS_COMPLETED, 'Synchronisation finished.');
    }

    public function markStopped(BokunSyncRun $run): void
    {
        $this->finalize($run, BokunSyncRun::STATUS_STOPPED, 'Synchronisation stopped. Everything already synced was kept.');
    }

    public function markFailed(BokunSyncRun $run, string $message, array $context = []): void
    {
        $run->forceFill([
            'error_message' => $message,
            'error_context' => $context !== [] ? $context : null,
        ])->save();

        $this->finalize($run, BokunSyncRun::STATUS_FAILED, $message, 'error');
    }

    public function failStale(BokunSyncRun $run): void
    {
        $message = $run->started_at === null
            ? 'The sync was never picked up by a queue worker. Make sure the queue worker is running, then try again.'
            : 'The sync stopped responding and was closed. Any data already synced was kept.';

        Log::warning('[bokun-sync] Closing stale run', ['run_id' => $run->id]);

        $run->forceFill(['error_message' => $message])->save();
        $this->finalize($run, BokunSyncRun::STATUS_FAILED, $message, 'error');
    }

    /**
     * @param  list<int>  $accountIds
     * @return list<int>
     */
    public function validateAccountIdsForSync(array $accountIds): array
    {
        $ids = array_values(array_unique(array_map('intval', $accountIds)));

        if ($ids === []) {
            throw new BokunException('Select at least one Bókun account to sync.');
        }

        $accounts = BokunAccount::query()
            ->active()
            ->whereIn('id', $ids)
            ->orderBy('id')
            ->get();

        if ($accounts->count() !== count($ids)) {
            throw new BokunException('Select only active Bókun accounts.');
        }

        foreach ($accounts as $account) {
            if (! $account->hasCredentials()) {
                throw new BokunException('Account "'.$account->name.'" is missing API credentials.');
            }
        }

        return $ids;
    }

    private function resumeCheckpoint(): ?array
    {
        $previous = BokunSyncRun::query()
            ->whereIn('status', [BokunSyncRun::STATUS_STOPPED, BokunSyncRun::STATUS_FAILED])
            ->latest('id')
            ->first();

        if (! $previous) {
            return null;
        }

        $processed = $previous->processedIds();

        if ($processed === []) {
            return null;
        }

        return [
            'resumed_from_run_id' => $previous->id,
            'resume_skip_ids' => $processed,
            'processed_ids' => [],
        ];
    }

    private function finalize(BokunSyncRun $run, string $status, string $message, string $level = 'info'): void
    {
        $run->forceFill([
            'status' => $status,
            'finished_at' => $run->finished_at ?? now(),
            'current_stage' => null,
            'current_item' => null,
            'current_operation' => $message,
            'active_sync_lock' => null,
            'last_heartbeat_at' => now(),
        ])->save();

        $this->progressFactory->for($run)->event($message, $level, BokunSyncRun::STAGE_FINISHING);

        $this->syncSettingsSummary($run);
    }

    private function syncSettingsSummary(BokunSyncRun $run): void
    {
        $settings = BokunSetting::singleton();

        $settings->update([
            'last_synced_at' => $run->finished_at ?? now(),
            'last_sync_status' => match ($run->status) {
                BokunSyncRun::STATUS_COMPLETED => BokunSetting::SYNC_SUCCESS,
                BokunSyncRun::STATUS_FAILED => BokunSetting::SYNC_FAILED,
                default => BokunSetting::SYNC_SUCCESS,
            },
            'last_sync_error' => $run->error_message,
            'last_sync_created' => $run->items_created,
            'last_sync_updated' => $run->items_updated,
        ]);
    }
}
