<?php
namespace App\Mail;
use App\Models\User;
use App\Models\Withdrawal;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class WithdrawalRejectedMail extends Mailable
{
    use SerializesModels;
    public function __construct(private Withdrawal $withdrawal, private User $vendor) {}
    public function build()
    {
        return $this->markdown('emails.vendor-withdrawal-rejected')
                    ->subject('Withdrawal Request - ' . $this->withdrawal->withdrawal_number)
                    ->with([
                        'withdrawal' => $this->withdrawal,
                        'vendor' => $this->vendor,
                    ]);
    }
}
