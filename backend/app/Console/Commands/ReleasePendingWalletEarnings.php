<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\WalletService;
use Illuminate\Console\Command;

class ReleasePendingWalletEarnings extends Command
{
    protected $signature = 'wallet:release-pending-earnings {--dry-run}';

    protected $description = 'Complete paid orders whose tour date has passed and release their pending wallet earnings into the withdrawable balance.';

    public function handle(WalletService $wallet): int
    {
        $today = now()->toDateString();
        $nowTime = now()->format('H:i:s');

        $orders = Order::query()
            ->where('status', Order::STATUS_ACTIVE)
            ->whereNotNull('tour_date')
            ->where(function ($query) use ($today, $nowTime) {
                $query->whereDate('tour_date', '<', $today)
                    ->orWhere(function ($query) use ($today, $nowTime) {
                        $query->whereDate('tour_date', $today)
                            ->where(function ($query) use ($nowTime) {
                                $query->whereNull('tour_time')
                                    ->orWhere('tour_time', '<=', $nowTime);
                            });
                    });
            })
            ->get();

        if ($orders->isEmpty()) {
            $this->info('No paid orders past their tour date.');

            return self::SUCCESS;
        }

        if ($this->option('dry-run')) {
            $this->info("Would complete {$orders->count()} order(s):");

            foreach ($orders as $order) {
                $this->line(" - {$order->order_number} (tour date: {$order->tour_date?->toDateString()})");
            }

            return self::SUCCESS;
        }

        foreach ($orders as $order) {
            $order->update([
                'status' => Order::STATUS_COMPLETE,
                'completed_at' => now(),
            ]);

            $wallet->releasePendingEarnings($order);

            $this->info("Completed order {$order->order_number} and released pending earnings.");
        }

        return self::SUCCESS;
    }
}
