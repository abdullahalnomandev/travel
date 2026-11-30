<?php

namespace App\Jobs;

use App\Models\Order;
use App\Services\Bokun\BokunBookingService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class AbortBokunReservationJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 20;

    public function __construct(public int $orderId) {}

    public function handle(BokunBookingService $bokun): void
    {
        $order = Order::query()->with('tour')->find($this->orderId);

        if (! $order) {
            return;
        }

        $bokun->abort($order);
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('Failed to abort Bókun reservation', [
            'order_id' => $this->orderId,
            'error' => $exception?->getMessage(),
        ]);
    }
}
