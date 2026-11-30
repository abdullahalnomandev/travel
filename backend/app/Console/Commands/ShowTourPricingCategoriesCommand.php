<?php

namespace App\Console\Commands;

use App\Models\Tour;
use Illuminate\Console\Command;

class ShowTourPricingCategoriesCommand extends Command
{
    protected $signature = 'tour:pricing-categories
                            {tour : Tour id, slug, or bokun_id}
                            {--json : Print default category as JSON only}';

    protected $description = 'Show synced Bókun pricing categories and the default guest type (after sync).';

    public function handle(): int
    {
        $key = (string) $this->argument('tour');

        $tour = Tour::query()
            ->when(is_numeric($key), fn ($q) => $q->where('id', (int) $key)->orWhere('bokun_id', (int) $key))
            ->when(! is_numeric($key), fn ($q) => $q->where('slug', $key))
            ->first();

        if (! $tour) {
            $this->error('Tour not found.');

            return self::FAILURE;
        }

        $default = $tour->defaultPricingCategory();

        if ($this->option('json')) {
            $this->line(json_encode($default, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) ?: 'null');

            return self::SUCCESS;
        }

        $this->info("Tour #{$tour->id} — {$tour->title}");
        $this->line('Bókun activity id: '.($tour->bokun_id ?: '—'));
        $this->line('Last synced: '.($tour->bokun_last_synced_at?->toDateTimeString() ?? '—'));
        $this->newLine();

        if ($default) {
            $this->info('Default (use this after sync):');
            $this->line("  id: {$default['id']}");
            $this->line('  title: '.($default['title'] ?? '—'));
            $this->line('  fullTitle: '.($default['fullTitle'] ?? '—'));
        } else {
            $this->warn('No default pricing category flagged. Re-sync from Bókun or set Default in Bókun admin.');
        }

        $this->newLine();
        $this->table(
            ['id', 'title', 'ticket', 'group', 'default'],
            collect($tour->publicPricingCategories())->map(fn (array $row) => [
                $row['id'],
                $row['title'] ?? '—',
                $row['ticketCategory'] ?? '—',
                $row['groupSize'] ?? '—',
                ! empty($row['defaultCategory']) ? 'yes' : '',
            ])->all()
        );

        return self::SUCCESS;
    }
}
