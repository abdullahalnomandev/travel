<?php

namespace App\Mail;

use App\Models\Order;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class OrderReadyForReviewMail extends Mailable
{
    use SerializesModels;

    public function __construct(
        private Order $order,
        private int $attempt = 1,
    ) {}

    public function build()
    {
        return $this->markdown('emails.customer-order-ready-for-review')
                    ->subject(($this->attempt >= 2 ? 'Still want to hear from you: ' : '').'Share Your Experience - '.$this->order->tour_title)
                    ->with([
                        'order' => $this->order,
                        'attempt' => $this->attempt,
                    ]);
    }
}
