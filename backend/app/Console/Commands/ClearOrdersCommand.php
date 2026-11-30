<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use Illuminate\Console\Command;
use Illuminate\Console\ConfirmableTrait;
use Illuminate\Support\Facades\DB;

/**
 * Clears order/transaction data only (orders, their payments and
 * cancellation/refund requests via cascade, and wallet transactions), then
 * zeroes out every wallet's balance/pending/earned/fee totals since none of
 * them have any real history left to justify a non-zero figure. Leaves
 * everything else — tours, users, wallets themselves, settings — untouched.
 * This is NOT a full database wipe.
 */
class ClearOrdersCommand extends Command
{
    use ConfirmableTrait;

    protected $signature = 'db:clear {--force : Skip the confirmation prompt}';

    protected $description = 'Delete all orders, payments, cancellation/refund requests, and wallet transactions, then reset wallet balances to zero.';

    public function handle(): int
    {
        if (! $this->confirmToProceed(
            'This will permanently delete ALL orders, payments, cancellation/refund requests, and wallet transactions, and reset every wallet balance to zero.'
        )) {
            return self::FAILURE;
        }

        $orderCount = Order::query()->count();
        $transactionCount = WalletTransaction::query()->count();

        DB::transaction(function () {
            WalletTransaction::query()->delete();
            Order::query()->delete(); // cascades to payments

            Wallet::query()->update([
                'balance' => 0,
                'pending_amount' => 0,
                'hold_amount' => 0,
                'total_earned' => 0,
                'total_withdraw' => 0,
                'total_fees' => 0,
            ]);
        });

        $this->info("Deleted {$orderCount} order(s) and {$transactionCount} wallet transaction(s). All wallet balances reset to zero.");

        return self::SUCCESS;
    }
}
