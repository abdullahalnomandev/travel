<?php

namespace App\Console\Commands;

use App\Jobs\SyncVendorBokunToursJob;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class BokunSyncCommand extends Command
{
    protected $signature = 'bokun:sync {vendor : Vendor user ID} {--meta-only : Update status and max guests without live price calls} {--now : Run the job immediately instead of queueing}';

    protected $description = 'Queue a Bókun tour sync job for a vendor.';

    public function handle(): int
    {
        $vendorId = (int) $this->argument('vendor');
        $withLivePrices = ! $this->option('meta-only');

        Log::info('[bokun-sync] Dispatching job from command', [
            'vendor_id' => $vendorId,
            'with_live_prices' => $withLivePrices,
            'now' => (bool) $this->option('now'),
        ]);

        if ($this->option('now')) {
            SyncVendorBokunToursJob::dispatchSync($vendorId, $withLivePrices);
            $this->info('Bókun sync job finished.');
        } else {
            SyncVendorBokunToursJob::dispatch($vendorId, $withLivePrices);
            $this->info('Bókun sync job queued.');
        }

        return self::SUCCESS;
    }
}
