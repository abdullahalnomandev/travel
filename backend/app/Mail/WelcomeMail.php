<?php
namespace App\Mail;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class WelcomeMail extends Mailable
{
    use SerializesModels;
    public function __construct(private User $user) {}
    public function build()
    {
        return $this->markdown('emails.customer-welcome')
                    ->subject('Welcome to ' . config('app.name') . '!')
                    ->with(['user' => $this->user]);
    }
}
