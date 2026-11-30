<?php

namespace App\Services\Tours;

use App\Http\Resources\TourTimelineEventResource;
use App\Models\Tour;

class TourLifecycleService
{
    /**
     * @return array<string, mixed>
     */
    public function payload(Tour $tour): array
    {
        $events = $tour->timelineEvents()
            ->with(['actor:id,name'])
            ->get();

        return [
            'tour' => [
                'id' => $tour->id,
                'title' => $tour->title,
                'is_active' => (bool) $tour->is_active,
                'is_published' => $tour->isPublished(),
                'is_suspended' => $tour->isSuspended(),
                'suspension_reason' => $tour->suspension_reason,
                'suspended_at' => $tour->suspended_at?->toIso8601String(),
            ],
            'timeline' => TourTimelineEventResource::collection($events)->resolve(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function statusCounts(): array
    {
        return [
            'active' => Tour::query()->published()->count(),
            'draft' => Tour::query()->where('is_active', false)->whereNull('suspended_at')->count(),
            'suspended' => Tour::query()->whereNotNull('suspended_at')->count(),
        ];
    }
}
