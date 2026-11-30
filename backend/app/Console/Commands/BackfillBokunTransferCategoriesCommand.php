<?php

namespace App\Console\Commands;

use App\Models\BokunSetting;
use App\Models\Category;
use App\Models\Tour;
use App\Services\Bokun\BokunException;
use App\Services\Bokun\BokunTourSyncService;
use App\Support\BokunTransferCategorySupport;
use Illuminate\Console\Command;

class BackfillBokunTransferCategoriesCommand extends Command
{
    protected $signature = 'bokun:backfill-transfer-categories {--limit=0 : Max tours to process} {--dry-run : Do not write changes}';

    protected $description = 'Refetch Bókun activities and store activity category keys; link TRANSFERS_AND_GROUND_TRANSPORT tours to the Transfers category.';

    public function handle(BokunTourSyncService $sync): int
    {
        $settings = BokunSetting::singleton();

        if (! $settings?->isReady()) {
            $this->error('Bókun is not configured. Add credentials in admin first.');

            return self::FAILURE;
        }

        $client = $settings->apiClient();
        $limit = (int) $this->option('limit');
        $dryRun = (bool) $this->option('dry-run');

        $query = Tour::query()
            ->where('from_bokun', true)
            ->whereNotNull('bokun_id')
            ->orderBy('id');

        if ($limit > 0) {
            $query->limit($limit);
        }

        $tours = $query->get();
        $this->info("Processing {$tours->count()} Bókun tours…");

        $transferCategory = Category::findOrCreateByName('Transfers', BokunTransferCategorySupport::KEY);
        $updated = 0;
        $transferLinked = 0;

        foreach ($tours as $tour) {
            try {
                $activity = $client->getActivity((int) $tour->bokun_id);
            } catch (BokunException $e) {
                $this->warn("Tour {$tour->id} (bokun {$tour->bokun_id}): {$e->getMessage()}");
                continue;
            } catch (\Throwable $e) {
                $this->warn("Tour {$tour->id}: {$e->getMessage()}");
                continue;
            }

            $keys = BokunTransferCategorySupport::collectCategoryKeys($activity);
            $isTransfer = in_array(BokunTransferCategorySupport::KEY, $keys, true)
                || BokunTransferCategorySupport::activityHasTransferCategory($activity);

            if ($dryRun) {
                $this->line("Tour {$tour->id}: keys=".json_encode($keys).' transfer='.($isTransfer ? 'yes' : 'no'));
                continue;
            }

            $tour->bokun_activity_categories = $keys !== [] ? $keys : null;

            if ($isTransfer) {
                $tour->category = $transferCategory->name;
                $tour->category_id = $transferCategory->id;
                $transferLinked++;
            }

            $tour->save();
            $updated++;
        }

        if ($dryRun) {
            $this->info('Dry run complete.');

            return self::SUCCESS;
        }

        $this->info("Updated {$updated} tours; {$transferLinked} linked as Transfers.");

        return self::SUCCESS;
    }
}
