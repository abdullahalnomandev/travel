<?php
namespace App\Mail;
use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class VendorVerificationRejectedMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private User $vendor,
        private VendorProfile $profile,
        private ?string $reason = null,
    ) {}
    public function build()
    {
        return $this->markdown('emails.vendor-verification-rejected')
                    ->subject('Vendor Verification - Additional Information Needed')
                    ->with([
                        'vendor' => $this->vendor,
                        'profile' => $this->profile,
                        'reason' => $this->reason,
                    ]);
    }
}
