<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\FrontendUrl;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class OrderConfirmedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        private readonly ?string $pdfContents = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Booking confirmed — Order '.$this->order->order_number,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.order-confirmed',
            with: [
                'order' => $this->order,
                'trackingUrl' => FrontendUrl::orderTrack($this->order->order_number),
            ],
        );
    }

    public function attachments(): array
    {
        if ($this->pdfContents !== null && $this->pdfContents !== '') {
            return [
                Attachment::fromData(
                    fn () => $this->pdfContents,
                    'ticket-'.$this->order->order_number.'.pdf'
                )->withMime('application/pdf'),
            ];
        }

        $path = $this->order->ticket_pdf_path;

        if (! $path || ! Storage::disk('local')->exists($path)) {
            return [];
        }

        $fullPath = Storage::disk('local')->path($path);

        return [
            Attachment::fromPath($fullPath)
                ->as('ticket-'.$this->order->order_number.'.pdf')
                ->withMime('application/pdf'),
        ];
    }
}
