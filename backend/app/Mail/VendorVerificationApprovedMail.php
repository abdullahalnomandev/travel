<?php
namespace App\Mail;
use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class VendorVerificationApprovedMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private User $vendor,
        private VendorProfile $profile,
        private ?float $commissionRate = null,
    ) {}
    public function build()
    {
        return $this->markdown('emails.vendor-verification-approved')
                    ->subject('Vendor Verification Approved!')
                    ->with([
                        'vendor' => $this->vendor,
                        'profile' => $this->profile,
                        'commissionRate' => $this->commissionRate,
                    ]);
    }
}
