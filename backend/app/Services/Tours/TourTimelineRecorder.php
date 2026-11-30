<?php

namespace App\Services\Tours;

use App\Models\Tour;
use App\Models\TourTimelineEvent;
use App\Models\User;

/**
 * Writes lifecycle events. Events are only ever appended — nothing in the workflow
 * updates or deletes an existing event.
 */
class TourTimelineRecorder
{
    public function record(
        Tour $tour,
        string $eventType,
        ?string $actorType = null,
        ?User $actor = null,
        ?string $message = null,
        array $metadata = [],
        string $visibility = TourTimelineEvent::VISIBILITY_ALL,
    ): TourTimelineEvent {
        return TourTimelineEvent::query()->create([
            'tour_id' => $tour->id,
            'event_type' => $eventType,
            'actor_type' => $actorType ?? $this->actorTypeFor($actor),
            'actor_id' => $actor?->id,
            'actor_name' => $actor?->name ?? ($actorType === TourTimelineEvent::ACTOR_SYSTEM ? 'Bókun sync' : null),
            'message' => $message,
            'metadata' => $metadata !== [] ? $metadata : null,
            'visibility' => $visibility,
        ]);
    }

    private function actorTypeFor(?User $actor): string
    {
        if (! $actor) {
            return TourTimelineEvent::ACTOR_SYSTEM;
        }

        return in_array($actor->role, ['admin', 'manager'], true)
            ? TourTimelineEvent::ACTOR_ADMIN
            : TourTimelineEvent::ACTOR_SYSTEM;
    }
}
