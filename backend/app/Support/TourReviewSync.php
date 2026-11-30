<?php

namespace App\Support;

use App\Models\Tour;
use App\Models\TourReview;

class TourReviewSync
{
    public static function syncTour(Tour $tour): void
    {
        $stats = TourReview::query()
            ->where('tour_id', $tour->id)
            ->where('status', TourReview::STATUS_PUBLISHED)
            ->selectRaw('AVG(rating) as avg_rating, COUNT(*) as reviews_count')
            ->first();

        $tour->update([
            'avg_rating' => round((float) ($stats->avg_rating ?? 0), 2),
            'reviews_count' => (int) ($stats->reviews_count ?? 0),
        ]);
    }
}
