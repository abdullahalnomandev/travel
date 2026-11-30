<?php

namespace App\Support;

use App\Mail\LowTourReviewAdminMail;
use App\Models\TourReview;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * Alerts platform admins when a published review is below the satisfaction threshold.
 */
final class LowTourReviewAdminNotifier
{
    /** Ratings below this value trigger an admin alert (4 stars = no alert). */
    public const ALERT_BELOW_RATING = 4;

    public function notifyIfNeeded(TourReview $review): void
    {
        $rating = (float) $review->rating;

        if ($rating >= self::ALERT_BELOW_RATING) {
            return;
        }

        $review->loadMissing('tour');
        $tour = $review->tour;
        $recipients = AdminNotificationRecipients::emails();

        if ($recipients === []) {
            Log::warning('[low-review] No admin recipients configured — skipping email', [
                'review_id' => $review->id,
                'rating' => $rating,
            ]);

            return;
        }

        $admin = AdminNotificationRecipients::primaryAdminUser();

        foreach ($recipients as $email) {
            Mail::to($email)->send(new LowTourReviewAdminMail($admin, $review));
        }

        Log::info('[low-review] Admin notified — tour review below 4 stars', [
            'review_id' => $review->id,
            'tour_id' => $tour?->id,
            'tour_title' => $tour?->title,
            'rating' => $rating,
            'admin_recipients' => $recipients,
        ]);
    }
}
