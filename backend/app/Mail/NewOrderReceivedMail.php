<?php
namespace App\Mail;
use App\Models\Order;
use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class NewOrderReceivedMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private Order $order,
        private User $vendor,
    ) {}
    public function build()
    {
        return $this->markdown('emails.vendor-new-order')
                    ->subject('New Booking Received - Order #' . $this->order->order_number)
                    ->with([
                        'order' => $this->order,
                        'vendor' => $this->vendor,
                    ]);
    }
}
