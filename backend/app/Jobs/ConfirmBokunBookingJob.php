<?php

namespace App\Jobs;

use App\Models\Order;
use App\Services\Bokun\BokunBookingService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class ConfirmBokunBookingJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public int $backoff = 30;

    public function __construct(public int $orderId) {}

    public function handle(BokunBookingService $bokun): void
    {
        $order = Order::query()->with(['tour', 'payment'])->find($this->orderId);

        if (! $order) {
            return;
        }

        $bokun->confirm($order);
    }

    public function failed(?Throwable $exception): void
    {
        $order = Order::query()->find($this->orderId);

        if ($order && $order->bokun_status !== Order::BOKUN_CONFIRMED) {
            $order->update(['bokun_status' => Order::BOKUN_FAILED]);
        }

        Log::error('Failed to confirm Bókun booking after retries', [
            'order_id' => $this->orderId,
            'error' => $exception?->getMessage(),
        ]);
    }
}
