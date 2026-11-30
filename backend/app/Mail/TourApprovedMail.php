<?php
namespace App\Mail;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TourApprovedMail extends Mailable
{
    use SerializesModels;
    public function __construct(private Tour $tour, private User $vendor) {}
    public function build()
    {
        return $this->markdown('emails.vendor-tour-approved')
                    ->subject('Your Tour is Live! - ' . $this->tour->title)
                    ->with([
                        'tour' => $this->tour,
                        'vendor' => $this->vendor,
                    ]);
    }
}
