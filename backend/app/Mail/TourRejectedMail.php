<?php
namespace App\Mail;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TourRejectedMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private Tour $tour,
        private User $vendor,
        private ?string $reason = null,
    ) {}
    public function build()
    {
        return $this->markdown('emails.vendor-tour-rejected')
                    ->subject('Tour Submission - ' . $this->tour->title)
                    ->with([
                        'tour' => $this->tour,
                        'vendor' => $this->vendor,
                        'reason' => $this->reason,
                    ]);
    }
}
