<?php

namespace App\Mail;

use App\Models\TourReview;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class LowTourReviewAdminMail extends Mailable
{
    use SerializesModels;

    public function __construct(
        private ?User $admin,
        private TourReview $review,
    ) {}

    public function build()
    {
        $tour = $this->review->tour;
        $title = $tour?->title ?? 'Tour';

        return $this->markdown('emails.admin-low-tour-review')
            ->subject('Low rating review ('.$this->review->rating.'/5) — '.$title)
            ->with([
                'admin' => $this->admin,
                'review' => $this->review,
                'tour' => $tour,
            ]);
    }
}
