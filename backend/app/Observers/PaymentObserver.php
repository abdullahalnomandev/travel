<?php

namespace App\Observers;

use App\Models\Order;
use App\Models\Payment;
use App\Services\WalletService;
use Illuminate\Support\Facades\DB;

class PaymentObserver
{
    public function created(Payment $payment): void
    {
        $this->settleWhenPaid($payment);
    }

    public function updated(Payment $payment): void
    {
        $this->settleWhenPaid($payment);
    }

    private function settleWhenPaid(Payment $payment): void
    {
        if ($payment->status !== Payment::STATUS_PAID) {
            return;
        }

        $payment->loadMissing('order.tour');

        if (! $payment->order) {
            return;
        }

        $orderId = $payment->order_id;

        DB::afterCommit(function () use ($orderId) {
            $order = Order::query()
                ->with(['payment', 'tour'])
                ->find($orderId);

            if (! $order?->payment) {
                return;
            }

            app(WalletService::class)->settlePaidOrder($order);
        });
    }
}
