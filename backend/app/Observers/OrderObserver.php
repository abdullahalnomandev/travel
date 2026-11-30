<?php

namespace App\Observers;

use App\Models\Order;
use App\Models\Payment;
use App\Services\WalletService;

class OrderObserver
{
    public function updated(Order $order): void
    {
        if (! $order->wasChanged('status') || ! $order->isPaid()) {
            return;
        }

        app(WalletService::class)->settlePaidOrder(
            $order->fresh(['payment', 'tour']),
        );
    }
}
