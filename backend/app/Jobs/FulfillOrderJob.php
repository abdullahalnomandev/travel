<?php

namespace App\Jobs;

use App\Mail\OrderConfirmedMail;
use App\Models\Order;
use App\Services\TicketPdfService;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

class FulfillOrderJob
{
    use Queueable;

    public function __construct(public int $orderId) {}

    public function handle(TicketPdfService $ticketPdfService): void
    {
        DB::transaction(function () use ($ticketPdfService) {
            $order = Order::query()->lockForUpdate()->find($this->orderId);

            if (! $order || ! $order->isPaid() || $order->fulfilled_at) {
                return;
            }

            $pdfPath = $ticketPdfService->generate($order);
            $pdfContents = Storage::disk('local')->get($pdfPath);

            if ($pdfContents === '' || $pdfContents === false) {
                Log::error('Ticket PDF is empty for order '.$order->order_number);

                return;
            }

            $order = $order->fresh();

            try {
                Mail::to($order->customer_email)->send(
                    new OrderConfirmedMail($order, $pdfContents)
                );
            } catch (\Throwable $e) {
                // The ticket/fulfillment must not depend on the confirmation
                // email actually going out — a mail-provider outage or quota
                // limit shouldn't block the customer's checkout from
                // completing. Log it so delivery can be investigated/retried.
                Log::error('Failed to send order confirmation email for '.$order->order_number.': '.$e->getMessage());
            }

            $order->update(['fulfilled_at' => now()]);
        });
    }
}
