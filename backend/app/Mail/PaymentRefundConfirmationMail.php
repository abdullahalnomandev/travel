<?php
namespace App\Mail;
use App\Models\Order;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class PaymentRefundConfirmationMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private Order $order,
        private int $refundAmount,
        private ?string $refundMethod = null,
    ) {}
    public function build()
    {
        return $this->markdown('emails.customer-refund-confirmation')
                    ->subject('Refund Processed - Order #' . $this->order->order_number)
                    ->with([
                        'order' => $this->order,
                        'refundAmount' => $this->refundAmount,
                        'refundMethod' => $this->refundMethod,
                    ]);
    }
}
