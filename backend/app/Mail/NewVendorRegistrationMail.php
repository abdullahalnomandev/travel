<?php
namespace App\Mail;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class NewVendorRegistrationMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private User $admin,
        private User $vendor,
    ) {}
    public function build()
    {
        return $this->markdown('emails.admin-new-vendor')
                    ->subject('New Vendor Registration - ' . $this->vendor->name)
                    ->with([
                        'admin' => $this->admin,
                        'vendor' => $this->vendor,
                    ]);
    }
}
