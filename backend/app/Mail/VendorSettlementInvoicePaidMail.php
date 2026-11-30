<?php

namespace App\Mail;

use App\Models\User;
use App\Models\VendorSettlementInvoice;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class VendorSettlementInvoicePaidMail extends Mailable
{
    use SerializesModels;

    public function __construct(
        private VendorSettlementInvoice $invoice,
        private ?User $recipient = null,
        private bool $forAdmin = false,
    ) {}

    public function build()
    {
        $period = $this->invoice->periodLabel();

        return $this->markdown('emails.settlement-invoice-paid')
            ->subject(
                $this->forAdmin
                    ? "Settlement invoice marked paid — {$this->invoice->invoice_number}"
                    : "Your settlement invoice was paid — {$period}"
            )
            ->with([
                'invoice' => $this->invoice,
                'recipient' => $this->recipient,
                'forAdmin' => $this->forAdmin,
            ]);
    }
}
