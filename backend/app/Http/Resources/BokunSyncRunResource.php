<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\BokunSyncRun
 */
class BokunSyncRunResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'status_label' => $this->statusLabel(),
            'is_active' => $this->isActive(),
            'stop_requested' => $this->stopRequested(),
            'trigger' => $this->trigger,
            'triggered_by' => $this->whenLoaded('triggeredBy', fn () => $this->triggeredBy?->name),

            'current_stage' => $this->current_stage,
            'current_operation' => $this->current_operation,
            'current_item' => $this->current_item,

            'total_items' => $this->total_items,
            'items_discovered' => $this->items_discovered,
            'items_processed' => $this->items_processed,
            'items_created' => $this->items_created,
            'items_updated' => $this->items_updated,
            'items_skipped' => $this->items_skipped,
            'items_failed' => $this->items_failed,
            'progress_percent' => $this->progressPercent(),

            'error_message' => $this->error_message,

            'queued_at' => $this->queued_at?->toIso8601String(),
            'started_at' => $this->started_at?->toIso8601String(),
            'finished_at' => $this->finished_at?->toIso8601String(),
            'elapsed_seconds' => $this->elapsedSeconds(),

            'resumed_from_run_id' => $this->checkpoint['resumed_from_run_id'] ?? null,
            'resume_skip_count' => count($this->checkpoint['resume_skip_ids'] ?? []),

            'events' => $this->whenLoaded('events', fn () => $this->events->map(fn ($event) => [
                'id' => $event->id,
                'level' => $event->level,
                'stage' => $event->stage,
                'message' => $event->message,
                'context' => $event->context,
                'created_at' => $event->created_at?->toIso8601String(),
            ])->values()),
        ];
    }
}
