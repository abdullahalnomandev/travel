<?php
namespace App\Mail;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class NewCustomerRegistrationMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private User $admin,
        private User $customer,
    ) {}
    public function build()
    {
        return $this->markdown('emails.admin-new-customer')
                    ->subject('New Customer Registration - ' . $this->customer->name)
                    ->with([
                        'admin' => $this->admin,
                        'customer' => $this->customer,
                    ]);
    }
}
