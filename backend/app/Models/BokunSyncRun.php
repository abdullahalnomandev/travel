<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BokunSyncRun extends Model
{
    public const STATUS_QUEUED = 'queued';

    public const STATUS_RUNNING = 'running';

    public const STATUS_STOPPING = 'stopping';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_STOPPED = 'stopped';

    public const STATUS_FAILED = 'failed';

    public const ACTIVE_STATUSES = [
        self::STATUS_QUEUED,
        self::STATUS_RUNNING,
        self::STATUS_STOPPING,
    ];

    public const STAGE_CONNECTING = 'connecting';

    public const STAGE_FETCHING = 'fetching';

    public const STAGE_PROCESSING = 'processing';

    public const STAGE_SAVING = 'saving';

    public const STAGE_WAITING = 'waiting';

    public const STAGE_FINISHING = 'finishing';

    public const STALE_MINUTES = 10;

    public const ACTIVE_SYNC_LOCK = 1;

    protected $fillable = [
        'triggered_by',
        'trigger',
        'status',
        'current_stage',
        'current_operation',
        'current_item',
        'total_items',
        'items_discovered',
        'items_processed',
        'items_created',
        'items_updated',
        'items_skipped',
        'items_failed',
        'checkpoint',
        'error_message',
        'error_context',
        'queued_at',
        'started_at',
        'finished_at',
        'stop_requested_at',
        'last_heartbeat_at',
        'active_sync_lock',
    ];

    protected function casts(): array
    {
        return [
            'checkpoint' => 'array',
            'error_context' => 'array',
            'queued_at' => 'datetime',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
            'stop_requested_at' => 'datetime',
            'last_heartbeat_at' => 'datetime',
            'total_items' => 'integer',
            'items_discovered' => 'integer',
            'items_processed' => 'integer',
            'items_created' => 'integer',
            'items_updated' => 'integer',
            'items_skipped' => 'integer',
            'items_failed' => 'integer',
        ];
    }

    public function triggeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by');
    }

    public function events(): HasMany
    {
        return $this->hasMany(BokunSyncEvent::class, 'sync_run_id')->orderBy('id');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereIn('status', self::ACTIVE_STATUSES);
    }

    public function isActive(): bool
    {
        return in_array($this->status, self::ACTIVE_STATUSES, true);
    }

    public function isFinished(): bool
    {
        return ! $this->isActive();
    }

    public function stopRequested(): bool
    {
        return $this->stop_requested_at !== null;
    }

    public function statusLabel(): string
    {
        return match ($this->status) {
            self::STATUS_QUEUED => 'Queued',
            self::STATUS_RUNNING => 'Running',
            self::STATUS_STOPPING => 'Stopping',
            self::STATUS_COMPLETED => 'Completed',
            self::STATUS_STOPPED => 'Stopped',
            self::STATUS_FAILED => 'Failed',
            default => ucfirst((string) $this->status),
        };
    }

    public function elapsedSeconds(): int
    {
        $start = $this->started_at ?? $this->queued_at ?? $this->created_at;

        if (! $start) {
            return 0;
        }

        return max(0, ($this->finished_at ?? now())->diffInSeconds($start, absolute: true));
    }

    public function progressPercent(): ?int
    {
        $total = $this->total_items ?: $this->items_discovered;

        if (! $total) {
            return null;
        }

        return (int) min(100, round(($this->items_processed / $total) * 100));
    }

    /**
     * @return list<int>
     */
    public function processedIds(): array
    {
        return array_values(array_filter(array_map('intval', $this->checkpoint['processed_ids'] ?? [])));
    }

    public function isStale(): bool
    {
        if (! $this->isActive()) {
            return false;
        }

        $reference = $this->last_heartbeat_at ?? $this->started_at ?? $this->queued_at ?? $this->created_at;

        return $reference !== null && $reference->lt(now()->subMinutes(self::STALE_MINUTES));
    }
}
