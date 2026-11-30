<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\FrontendUrl;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OrderCancelledMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        public int $refundHours,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Cancellation received — Order '.$this->order->order_number,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.order-cancelled',
            with: [
                'order' => $this->order,
                'refundHours' => $this->refundHours,
                'trackingUrl' => FrontendUrl::orderTrack($this->order->order_number),
            ],
        );
    }
}
