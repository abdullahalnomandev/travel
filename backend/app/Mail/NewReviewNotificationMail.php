<?php
namespace App\Mail;
use App\Models\TourReview;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class NewReviewNotificationMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private TourReview $review,
        private User $vendor,
        private ?float $tourAverageRating = null,
        private ?int $totalReviews = null,
    ) {}
    public function build()
    {
        return $this->markdown('emails.vendor-new-review')
                    ->subject('New Review Received - ' . $this->review->tour->title)
                    ->with([
                        'review' => $this->review,
                        'vendor' => $this->vendor,
                        'tourAverageRating' => $this->tourAverageRating,
                        'totalReviews' => $this->totalReviews,
                    ]);
    }
}
