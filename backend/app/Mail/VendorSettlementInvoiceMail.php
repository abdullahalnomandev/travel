<?php

namespace App\Mail;

use App\Models\VendorSettlementInvoice;
use App\Support\FrontendUrl;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class VendorSettlementInvoiceMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public VendorSettlementInvoice $invoice,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Settlement invoice '.$this->invoice->invoice_number,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.vendor-settlement-invoice',
            with: [
                'invoice' => $this->invoice,
                'lines' => $this->invoice->lines,
                'walletUrl' => FrontendUrl::vendorSettlementInvoice($this->invoice->invoice_number),
            ],
        );
    }
}
