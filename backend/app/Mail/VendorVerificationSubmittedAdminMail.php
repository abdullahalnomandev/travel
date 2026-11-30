<?php

namespace App\Mail;

use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class VendorVerificationSubmittedAdminMail extends Mailable
{
    use SerializesModels;

    public function __construct(
        private ?User $admin,
        private User $vendor,
        private VendorProfile $profile,
    ) {}

    public function build()
    {
        return $this->markdown('emails.admin-vendor-verification-submitted')
            ->subject('Vendor verification submitted — '.$this->vendor->name)
            ->with([
                'admin' => $this->admin,
                'vendor' => $this->vendor,
                'profile' => $this->profile,
            ]);
    }
}
