<?php

namespace App\Services\Bokun;

use App\Models\BokunSyncEvent;
use App\Models\BokunSyncRun;
use Illuminate\Support\Facades\DB;

/**
 * Writes sync progress to the run row and its event log.
 *
 * Everything the modal shows comes from here, so the backend stays the source of
 * truth even if the vendor refreshes the page or opens a second tab.
 */
class BokunSyncProgress
{
    /** Counters are flushed at most this often to keep the sync loop cheap. */
    private const FLUSH_EVERY_SECONDS = 1;

    private array $pending = [];

    private ?float $lastFlush = null;

    public function __construct(public readonly BokunSyncRun $run) {}

    public function stage(string $stage, string $operation, ?string $item = null): void
    {
        $this->pending['current_stage'] = $stage;
        $this->pending['current_operation'] = $operation;
        $this->pending['current_item'] = $item;

        $this->flush(force: true);
    }

    public function item(?string $item): void
    {
        $this->pending['current_item'] = $item;
        $this->flush();
    }

    /**
     * Append a progress event and immediately reflect it as the current operation.
     */
    public function event(string $message, string $level = 'info', ?string $stage = null, array $context = []): void
    {
        BokunSyncEvent::query()->create([
            'sync_run_id' => $this->run->id,
            'level' => $level,
            'stage' => $stage ?? $this->pending['current_stage'] ?? $this->run->current_stage,
            'message' => $message,
            'context' => $context !== [] ? $context : null,
            'created_at' => now(),
        ]);

        if ($level === 'info') {
            $this->pending['current_operation'] = $message;

            if ($stage) {
                $this->pending['current_stage'] = $stage;
            }
        }

        $this->flush(force: true);
    }

    public function discovered(int $count): void
    {
        $this->pending['items_discovered'] = $count;
        $this->pending['total_items'] = $count;
        $this->flush(force: true);
    }

    /**
     * Record the outcome of one item and remember it in the checkpoint.
     */
    public function itemDone(string $outcome, ?int $bokunId = null): void
    {
        $column = match ($outcome) {
            'created' => 'items_created',
            'updated' => 'items_updated',
            'skipped' => 'items_skipped',
            default => 'items_failed',
        };

        $run = $this->run;
        $run->items_processed = $run->items_processed + 1;
        $run->{$column} = $run->{$column} + 1;

        $this->pending['items_processed'] = $run->items_processed;
        $this->pending[$column] = $run->{$column};

        if ($bokunId !== null && $outcome !== 'failed') {
            $checkpoint = $run->checkpoint ?? [];
            $processed = $checkpoint['processed_ids'] ?? [];
            $processed[] = $bokunId;
            $checkpoint['processed_ids'] = array_values(array_unique(array_map('intval', $processed)));
            $checkpoint['updated_at'] = now()->toIso8601String();

            $run->checkpoint = $checkpoint;
            $this->pending['checkpoint'] = $checkpoint;
        }

        // Counters and checkpoints must survive a crash, so flush themon every item.
        $this->flush(force: true);
    }

    public function heartbeat(): void
    {
        $this->flush(force: true);
    }

    /**
     * Fresh read of the stop flag: the vendor may press Stop mid-run.
     */
    public function shouldStop(): bool
    {
        $row = DB::table('bokun_sync_runs')
            ->where('id', $this->run->id)
            ->first(['stop_requested_at', 'status']);

        return $row !== null
            && ($row->stop_requested_at !== null || $row->status === BokunSyncRun::STATUS_STOPPING);
    }

    private function flush(bool $force = false): void
    {
        $now = microtime(true);

        if (! $force && $this->lastFlush !== null && ($now - $this->lastFlush) < self::FLUSH_EVERY_SECONDS) {
            return;
        }

        $this->lastFlush = $now;

        $payload = array_merge($this->pending, ['last_heartbeat_at' => now()]);
        $this->pending = [];

        // updateQuietly on the query builder: never overwrite stop_requested_at or
        // status, which the vendor's stop request owns.
        BokunSyncRun::query()->where('id', $this->run->id)->update($this->serialize($payload));

        foreach ($payload as $key => $value) {
            if ($key !== 'last_heartbeat_at') {
                $this->run->setAttribute($key, $value);
            }
        }

        $this->run->syncOriginalAttributes(array_keys($payload));
    }

    private function serialize(array $payload): array
    {
        foreach (['checkpoint', 'error_context'] as $jsonColumn) {
            if (array_key_exists($jsonColumn, $payload) && is_array($payload[$jsonColumn])) {
                $payload[$jsonColumn] = json_encode($payload[$jsonColumn]);
            }
        }

        return $payload;
    }
}
