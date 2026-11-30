<?php

namespace App\Mail;

use App\Models\Tour;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TourSubmittedAdminMail extends Mailable
{
    use SerializesModels;

    public function __construct(
        private ?User $admin,
        private Tour $tour,
        private User $vendor,
    ) {}

    public function build()
    {
        return $this->markdown('emails.admin-tour-submitted')
            ->subject('Tour submitted for approval — '.$this->tour->title)
            ->with([
                'admin' => $this->admin,
                'tour' => $this->tour,
                'vendor' => $this->vendor,
            ]);
    }
}
