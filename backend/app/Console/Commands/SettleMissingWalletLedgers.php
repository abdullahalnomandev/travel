<?php

namespace App\Console\Commands;

use App\Services\WalletService;
use Illuminate\Console\Command;

class SettleMissingWalletLedgers extends Command
{
    protected $signature = 'wallet:settle-missing';

    protected $description = 'Credit admin wallet for paid orders missing payment_received ledger rows';

    public function handle(WalletService $wallet): int
    {
        $count = $wallet->settleMissingLedgersForPaidOrders();

        $this->info("Settled {$count} paid order(s) into the platform wallet.");

        return self::SUCCESS;
    }
}
