<?php

namespace App\Console\Commands;

use App\Models\Tour;
use App\Models\VendorBokunSetting;
use App\Services\Bokun\BokunClient;
use App\Services\Bokun\BokunException;
use App\Services\Bokun\BokunTourSyncService;
use Illuminate\Console\Command;

class RefreshBokunFromPricesCommand extends Command
{
    protected $signature = 'bokun:refresh-prices {--vendor= : Vendor ID to refresh} {--limit=0 : Max tours to update}';

    protected $description = 'Refresh stored starting prices for existing Bókun tours from live availability.';

    public function handle(BokunTourSyncService $sync): int
    {
        $vendorId = $this->option('vendor');
        $limit = (int) $this->option('limit');

        $settingsQuery = VendorBokunSetting::query()->where('is_enabled', true);
        if ($vendorId) {
            $settingsQuery->where('vendor_id', (int) $vendorId);
        }

        $settingsList = $settingsQuery->get();
        if ($settingsList->isEmpty()) {
            $this->warn('No enabled Bókun vendor settings found.');

            return self::SUCCESS;
        }

        $updated = 0;
        $skipped = 0;

        foreach ($settingsList as $settings) {
            if (! $settings->hasCredentials()) {
                $this->warn("Vendor {$settings->vendor_id} is missing credentials.");
                continue;
            }

            $client = BokunClient::forSettings($settings);
            $query = Tour::query()
                ->with('options')
                ->where('vendor_id', $settings->vendor_id)
                ->where('from_bokun', true)
                ->whereNotNull('bokun_id')
                ->where('from_price', 0)
                ->orderBy('id');

            if ($limit > 0) {
                $query->limit($limit);
            }

            $tours = $query->get();
            $this->info("Refreshing {$tours->count()} Bókun tours for vendor {$settings->vendor_id}...");

            foreach ($tours as $tour) {
                try {
                    $didUpdate = $sync->refreshTourFromPrice($tour, $client, $settings->currency);
                    if ($didUpdate) {
                        $updated++;
                        $this->line("  #{$tour->id} {$tour->title}: {$tour->from_price} cents");
                    } else {
                        $skipped++;
                        $this->line("  #{$tour->id} {$tour->title}: no priced availability");
                    }
                } catch (BokunException $e) {
                    $skipped++;
                    $this->error("  #{$tour->id} {$tour->title}: {$e->getMessage()}");
                }

                usleep(80000);
            }
        }

        $this->info("Done. Updated {$updated}, skipped {$skipped}.");

        return self::SUCCESS;
    }
}
