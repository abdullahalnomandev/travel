<?php

namespace App\Mail;

use App\Models\Order;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AdminOrderEventMail extends Mailable
{
    use SerializesModels;

    public function __construct(
        private ?User $admin,
        private Order $order,
        private string $event = 'created',
    ) {}

    public function build()
    {
        $subject = $this->event === 'cancelled'
            ? 'Order cancelled — '.$this->order->order_number
            : 'New order — '.$this->order->order_number;

        return $this->markdown('emails.admin-order-event')
            ->subject($subject)
            ->with([
                'admin' => $this->admin,
                'order' => $this->order,
                'event' => $this->event,
            ]);
    }
}
