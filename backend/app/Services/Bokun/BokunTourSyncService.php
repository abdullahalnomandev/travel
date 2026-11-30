<?php

namespace App\Services\Bokun;

use App\Models\BokunAccount;
use App\Models\BokunSyncRun;
use App\Models\Category;
use App\Models\Tour;
use App\Models\TourTimelineEvent;
use App\Models\User;
use App\Models\BokunSetting;
use App\Services\Tours\TourTimelineRecorder;
use App\Support\BokunPublicBookingHorizon;
use App\Support\BokunTransferAvailabilitySync;
use App\Support\BokunTransferCategorySupport;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class BokunTourSyncService
{
    public function __construct(
        private readonly TourTimelineRecorder $timeline,
        private readonly BokunSyncProgressFactory $progressFactory,
        private readonly BokunTransferAvailabilitySync $transferAvailabilitySync,
    ) {}

    /**
     * @param  BokunSyncRun|null  $run  Progress is reported against this run and the
     *                                  loop stops between items when the vendor asks.
     * @return array{created: int, updated: int, skipped: int, failed: int, new_tour_ids: list<int>, stopped: bool, discovered: int}
     */
    public function syncPlatform(bool $withLivePrices = true, ?BokunSyncRun $run = null): array
    {
        $this->debug('Sync started', ['with_live_prices' => $withLivePrices]);

        $progress = $run ? $this->progressFactory->for($run) : null;
        $progress?->event('Connecting to Bókun', 'info', BokunSyncRun::STAGE_CONNECTING);

        $settings = BokunSetting::singleton();

        if (! $settings?->isReady()) {
            $this->debug( 'Sync aborted: Bókun is not ready');
            throw new BokunException('Bókun is not enabled or credentials are missing.');
        }

        $this->debug( 'Settings ready', [
            'currency' => $settings->currency,
            'access_key_suffix' => $settings->access_key ? substr((string) $settings->access_key, -4) : null,
        ]);

        $accountIds = array_values(array_unique(array_map('intval', $run?->checkpoint['account_ids'] ?? [])));

        if ($accountIds !== []) {
            return $this->syncQueuedAccounts($accountIds, $withLivePrices, $run, $settings, $progress);
        }

        return $this->syncAccountPass(
            $settings->apiClient(),
            (string) ($settings->currency ?: 'USD'),
            $withLivePrices,
            $run,
            $settings,
            $progress,
            reconcileRemoved: true,
            persistSettings: true,
            bokunAccountId: BokunAccount::primary()?->id,
        );
    }

    /**
     * @param  list<int>  $accountIds
     * @return array{created: int, updated: int, skipped: int, failed: int, new_tour_ids: list<int>, stopped: bool, discovered: int}
     */
    private function syncQueuedAccounts(
        array $accountIds,
        bool $withLivePrices,
        ?BokunSyncRun $run,
        BokunSetting $settings,
        ?BokunSyncProgress $progress,
    ): array {
        $completed = array_flip(array_map('intval', $run?->checkpoint['completed_account_ids'] ?? []));
        $accounts = BokunAccount::query()
            ->active()
            ->whereIn('id', $accountIds)
            ->orderBy('id')
            ->get()
            ->filter(fn (BokunAccount $account) => in_array($account->id, $accountIds, true))
            ->values();

        $created = 0;
        $updated = 0;
        $failed = 0;
        $skipped = 0;
        $newTourIds = [];
        $stopped = false;
        $discovered = 0;
        $reconcileRemoved = $accounts->count() === 1;

        $position = 0;

        foreach ($accounts as $account) {
            if (isset($completed[$account->id])) {
                continue;
            }

            $position++;

            if ($progress?->shouldStop()) {
                $stopped = true;
                $progress->event('Stopping after the current item — already synced data is kept.', 'warning', BokunSyncRun::STAGE_FINISHING);

                break;
            }

            $label = $account->name ?: ('Account #'.$account->id);
            $progress?->event(
                'Syncing Bókun account "'.$label.'" ('.$position.' of '.$accounts->count().')',
                'info',
                BokunSyncRun::STAGE_CONNECTING,
                ['bokun_account_id' => $account->id],
            );

            $partial = $this->syncAccountPass(
                BokunClient::forAccount($account),
                (string) ($account->currency ?: $settings->currency ?: 'USD'),
                $withLivePrices,
                $run,
                $settings,
                $progress,
                reconcileRemoved: $reconcileRemoved,
                persistSettings: false,
                bokunAccountId: $account->id,
            );

            $created += $partial['created'];
            $updated += $partial['updated'];
            $failed += $partial['failed'];
            $skipped += $partial['skipped'];
            $discovered += $partial['discovered'];
            $newTourIds = array_merge($newTourIds, $partial['new_tour_ids']);
            $stopped = $partial['stopped'];

            if (! $stopped) {
                $this->markAccountSyncComplete($run, $account->id);
            }

            if ($stopped) {
                break;
            }
        }

        if ($position > 0) {
            $progress?->event('Saving synchronisation results', 'info', BokunSyncRun::STAGE_SAVING);

            $settings->update([
                'last_synced_at' => now(),
                'last_sync_status' => BokunSetting::SYNC_SUCCESS,
                'last_sync_error' => null,
                'last_sync_created' => $created,
                'last_sync_updated' => $updated,
                'last_sync_new_tour_ids' => $newTourIds,
            ]);
        }

        $this->debug('Sync finished (multi-account)', [
            'created' => $created,
            'updated' => $updated,
            'failed' => $failed,
            'skipped' => $skipped,
            'stopped' => $stopped,
            'account_ids' => $accountIds,
        ]);

        return [
            'created' => $created,
            'updated' => $updated,
            'skipped' => $skipped,
            'failed' => $failed,
            'new_tour_ids' => $newTourIds,
            'stopped' => $stopped,
            'discovered' => $discovered,
        ];
    }

    /**
     * @return array{created: int, updated: int, skipped: int, failed: int, new_tour_ids: list<int>, stopped: bool, discovered: int}
     */
    private function syncAccountPass(
        BokunClient $client,
        string $currency,
        bool $withLivePrices,
        ?BokunSyncRun $run,
        BokunSetting $settings,
        ?BokunSyncProgress $progress,
        bool $reconcileRemoved,
        bool $persistSettings,
        ?int $bokunAccountId = null,
    ): array {
        $created = 0;
        $updated = 0;
        $failed = 0;
        $skipped = 0;
        $newTourIds = [];
        $stopped = false;

        // Items a previous stopped run already handled: skip them instead of
        // refetching, but never delete or duplicate what they produced.
        $resumeSkipIds = array_flip(array_map('intval', $run?->checkpoint['resume_skip_ids'] ?? []));
        if ($resumeSkipIds !== []) {
            $stillLocal = Tour::query()
                ->whereIn('bokun_id', array_keys($resumeSkipIds))
                ->when($bokunAccountId !== null, fn ($q) => $q->where('bokun_account_id', $bokunAccountId))
                ->pluck('bokun_id')
                ->map(fn ($id) => (int) $id)
                ->all();
            $stillLocal = array_flip($stillLocal);
            $resumeSkipIds = array_intersect_key($resumeSkipIds, $stillLocal);
        }

        $progress?->event('Fetching tours and packages from Bókun', 'info', BokunSyncRun::STAGE_FETCHING);
        $this->debug( 'Collecting activity IDs from Bókun search');
        $syncedIds = $this->collectActivityIds($client, $progress);

        $progress?->discovered(count($syncedIds));
        $progress?->event(
            count($syncedIds).' item(s) discovered in Bókun',
            'info',
            BokunSyncRun::STAGE_PROCESSING,
            ['already_synced_in_previous_run' => count($resumeSkipIds)],
        );

        $chunks = array_chunk($syncedIds, 5);
        $totalChunks = count($chunks);

        $this->debug( 'Activity IDs collected', [
            'total_ids' => count($syncedIds),
            'chunk_size' => 5,
            'chunks' => $totalChunks,
            'ids' => $syncedIds,
        ]);

        foreach ($chunks as $chunkIndex => $chunk) {
            $this->debug( 'Processing chunk', [
                'chunk' => $chunkIndex + 1,
                'of' => $totalChunks,
                'ids' => $chunk,
            ]);

            foreach ($chunk as $activityId) {
                if ($progress?->shouldStop()) {
                    $stopped = true;
                    $progress->event('Stopping after the current item — already synced data is kept.', 'warning', BokunSyncRun::STAGE_FINISHING);

                    break 2;
                }

                if (isset($resumeSkipIds[$activityId])) {
                    $skipped++;
                    $progress?->itemDone('skipped', $activityId);
                    $this->debug( 'Skipped activity already synced by a previous run', ['bokun_id' => $activityId]);

                    continue;
                }

                usleep(120000);

                try {
                    $progress?->stage(BokunSyncRun::STAGE_FETCHING, 'Fetching item from Bókun', '#'.$activityId);
                    $this->debug( 'Fetching activity', ['bokun_id' => $activityId]);
                    $activity = $client->getActivity($activityId);

                    $title = $activity['title'] ?? $activity['name'] ?? ('#'.$activityId);
                    $progress?->stage(BokunSyncRun::STAGE_SAVING, 'Saving item', (string) $title);

                    $this->debug( 'Activity fetched', [
                        'bokun_id' => $activityId,
                        'title' => $title,
                    ]);

                    $result = $this->upsertActivity($activity, $currency, $client, $withLivePrices, $bokunAccountId);

                    if ($result['created']) {
                        $created++;
                        $newTourIds[] = $result['tour_id'];
                        $progress?->itemDone('created', $activityId);
                        $progress?->event('Created "'.$title.'"', 'info', BokunSyncRun::STAGE_SAVING);
                        $this->debug( 'Activity created', ['bokun_id' => $activityId]);
                    } else {
                        $updated++;
                        $progress?->itemDone('updated', $activityId);
                        $this->debug( 'Activity updated', ['bokun_id' => $activityId]);
                    }
                } catch (\Throwable $e) {
                    $failed++;
                    $progress?->itemDone('failed', $activityId);
                    $progress?->event(
                        'Failed to sync item #'.$activityId.': '.$e->getMessage(),
                        'error',
                        BokunSyncRun::STAGE_PROCESSING,
                        ['bokun_id' => $activityId],
                    );
                    $this->debug( 'Activity sync failed', [
                        'bokun_id' => $activityId,
                        'error' => $e->getMessage(),
                    ], 'error');
                }
            }
        }

        // Deactivating items missing from Bókun is only safe after a full pass:
        // a stopped or partially failed run has not seen every item yet.
        $fullPassCompleted = $reconcileRemoved && ! $stopped && $failed === 0 && $syncedIds !== [];

        if ($fullPassCompleted) {
            $progress?->stage(BokunSyncRun::STAGE_FINISHING, 'Reconciling items removed from Bókun');

            $missing = Tour::query()
                ->where('from_bokun', true)
                ->whereNotNull('bokun_id')
                ->whereNotIn('bokun_id', $syncedIds)
                ->where('is_active', true)
                ->get();

            foreach ($missing as $tour) {
                $tour->update(['is_active' => false]);

                $this->timeline->record(
                    tour: $tour,
                    eventType: TourTimelineEvent::TYPE_BOKUN_REMOVED,
                    actorType: TourTimelineEvent::ACTOR_SYSTEM,
                    message: 'This item is no longer returned by Bókun, so it was set to draft.',
                    metadata: ['bokun_id' => $tour->bokun_id],
                );
            }

            $this->debug( 'Deactivated tours missing from Bókun', [
                'deactivated' => $missing->count(),
            ]);
        } else {
            $this->debug( 'Skipped deactivation: sync did not complete a full pass');
        }

        if ($persistSettings) {
            $progress?->event('Saving synchronisation results', 'info', BokunSyncRun::STAGE_SAVING);

            $settings->update([
                'last_synced_at' => now(),
                'last_sync_status' => BokunSetting::SYNC_SUCCESS,
                'last_sync_error' => null,
                'last_sync_created' => $created,
                'last_sync_updated' => $updated,
                'last_sync_new_tour_ids' => $newTourIds,
            ]);
        }

        $this->debug( 'Sync finished', [
            'created' => $created,
            'updated' => $updated,
            'failed' => $failed,
            'skipped' => $skipped,
            'stopped' => $stopped,
        ]);

        return [
            'created' => $created,
            'updated' => $updated,
            'skipped' => $skipped,
            'failed' => $failed,
            'new_tour_ids' => $newTourIds,
            'stopped' => $stopped,
            'discovered' => count($syncedIds),
        ];
    }

    private function markAccountSyncComplete(?BokunSyncRun $run, int $accountId): void
    {
        if (! $run) {
            return;
        }

        $checkpoint = $run->checkpoint ?? [];
        $completed = array_map('intval', $checkpoint['completed_account_ids'] ?? []);
        $completed[] = $accountId;
        $checkpoint['completed_account_ids'] = array_values(array_unique($completed));

        $run->forceFill(['checkpoint' => $checkpoint])->save();
    }

    /**
     * @return list<int>
     */
    private function collectActivityIds(BokunClient $client, ?BokunSyncProgress $progress = null): array
    {
        $ids = [];
        $page = 1;
        $pageSize = 50;

        do {
            $this->debug( 'Searching activities', [
                'page' => $page,
                'page_size' => $pageSize,
            ]);

            // Stop between pages too, so a stop request does not have to wait for
            // every page of a large catalogue to be fetched first.
            if ($progress?->shouldStop()) {
                $progress->event('Stopped while fetching the item list.', 'warning', BokunSyncRun::STAGE_FINISHING);

                break;
            }

            $progress?->stage(BokunSyncRun::STAGE_FETCHING, 'Fetching page '.$page.' of Bókun items');
            $response = $client->searchActivities($page, $pageSize);
            $items = $response['items'] ?? $response['results'] ?? (array_is_list($response) ? $response : []);
            $totalHits = (int) ($response['totalHits'] ?? $response['total'] ?? 0);
            $fetched = count($items);

            $this->debug( 'Search page received', [
                'page' => $page,
                'fetched' => $fetched,
                'total_hits' => $totalHits,
                'response_keys' => array_keys(is_array($response) ? $response : []),
            ]);

            foreach ($items as $item) {
                $activityId = (int) ($item['id'] ?? 0);
                if ($activityId < 1) {
                    $this->debug( 'Skipped search item without id', [
                        'item_keys' => array_keys(is_array($item) ? $item : []),
                    ]);
                    continue;
                }

                $ids[] = $activityId;
            }

            $page++;
        } while ($fetched >= $pageSize && ($totalHits === 0 || (($page - 1) * $pageSize) < $totalHits));

        $uniqueIds = array_values(array_unique($ids));

        $this->debug( 'Finished collecting activity IDs', [
            'raw_count' => count($ids),
            'unique_count' => count($uniqueIds),
        ]);

        return $uniqueIds;
    }

    public function refreshTourFromPrice(Tour $tour, BokunClient $client, string $fallbackCurrency): bool
    {
        $bokunId = (int) $tour->bokun_id;
        if ($bokunId < 1) {
            return false;
        }

        $currency = strtoupper((string) ($tour->currency ?: $fallbackCurrency));
        $start = now()->toDateString();
        $syncDays = max(14, (int) config('services.bokun.sync_availability_days', 120));
        $end = now()->addDays($syncDays)->toDateString();

        try {
            try {
                $availabilities = $client->getAvailabilities($bokunId, $start, $end);
            } catch (BokunException) {
                $availabilities = [];
            }

            $activity = [
                'pricingCategories' => $tour->bokun_pricing_categories ?? [],
            ];

            $prices = $this->extractPrices($activity, $currency, $availabilities, []);

            if ($prices['from'] < 1) {
                try {
                    $priceList = $client->getPriceList($bokunId, $start, $end);
                } catch (BokunException) {
                    $priceList = [];
                }

                $prices = $this->extractPrices($activity, $currency, $availabilities, $priceList);
            }

            if ($prices['from'] < 1) {
                return false;
            }

            $tour->update([
                'base_price' => $prices['base'],
                'from_price' => $prices['from'],
                'adult_price' => $prices['adult'],
                'child_price' => $prices['child'],
            ]);

            try {
                $activity = $client->getActivity($bokunId);
                $this->syncTourBokunAvailabilityFromRaw($tour->fresh(), $bokunId, $activity, $availabilities);
            } catch (\Throwable $e) {
                $this->debug('refreshTourFromPrice availability index sync failed', [
                    'tour_id' => $tour->id,
                    'bokun_id' => $bokunId,
                    'error' => $e->getMessage(),
                ], 'warning');
            }

            foreach ($tour->options as $option) {
                $rateId = (int) ($option->bokun_rate_id ?? 0);
                $option->update([
                    'price' => ($rateId && isset($prices['by_rate'][$rateId]))
                        ? $prices['by_rate'][$rateId]
                        : $prices['adult'],
                ]);
            }

            return true;
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * @return list<array{key: string, label: string, current: string, incoming: string}>
     */
    public function previewTourResync(Tour $tour): array
    {
        $incoming = $this->incomingTourState($tour);
        $current = $this->currentTourState($tour);
        $changes = [];

        foreach (self::resyncFields() as $key => $label) {
            if (! $this->valuesDiffer($current[$key] ?? null, $incoming['compare'][$key] ?? null)) {
                continue;
            }

            $changes[] = [
                'key' => $key,
                'label' => $label,
                'current' => $this->displayValue($key, $current[$key] ?? null),
                'incoming' => $this->displayValue($key, $incoming['compare'][$key] ?? null),
            ];
        }

        return $changes;
    }

    /**
     * @param  list<string>  $fields
     */
    public function applyTourResync(Tour $tour, array $fields, ?User $actor = null): Tour
    {
        $incoming = $this->incomingTourState($tour);
        $allowed = array_keys(self::resyncFields());
        $selected = array_values(array_intersect($fields, $allowed));

        if ($selected === []) {
            throw new BokunException('Select at least one change to apply.');
        }

        $attributes = [
            'bokun_last_synced_at' => now(),
        ];

        foreach ($selected as $field) {
            foreach ($incoming['apply'][$field] ?? [] as $column => $value) {
                $attributes[$column] = $value;
            }
        }

        if (in_array('category', $selected, true)) {
            $categoryName = trim((string) ($incoming['compare']['category'] ?? ''));
            $category = $categoryName !== ''
                ? Category::findOrCreateByName($categoryName, $incoming['category_key'] ?? null)
                : null;

            $attributes['category'] = $category?->name;
            $attributes['category_id'] = $category?->id;
        }

        $tour->update($attributes);

        if (in_array('photos', $selected, true)) {
            $this->syncPhotos($tour, $incoming['photos']);
        }

        if (in_array('packages', $selected, true) || in_array('from_price', $selected, true)) {
            $this->syncRates($tour->fresh(), $incoming['activity'], $incoming['currency'], $incoming['prices']);
        }

        $tour = $tour->fresh();

        $this->timeline->record(
            tour: $tour,
            eventType: TourTimelineEvent::TYPE_ITEM_MODIFIED,
            actorType: TourTimelineEvent::ACTOR_ADMIN,
            actor: $actor,
            message: 'Applied selected changes from Bókun.',
            metadata: ['fields' => $selected],
        );

        if ($incoming['availability_fetch_ok'] ?? false) {
            $this->syncTourBokunAvailabilityFromRaw(
                $tour->fresh(),
                (int) $tour->bokun_id,
                $incoming['activity'],
                $incoming['availabilities'] ?? [],
            );
        }

        $this->debug('Applied selective resync', [
            'tour_id' => $tour->id,
            'bokun_id' => $tour->bokun_id,
            'fields' => $selected,
            'availability_dates_refreshed' => (bool) ($incoming['availability_fetch_ok'] ?? false),
        ]);

        return $tour->fresh();
    }

    /**
     * @return array<string, string>
     */
    private static function resyncFields(): array
    {
        return [
            'title' => 'Title',
            'destination' => 'Destination',
            'category' => 'Category',
            'from_price' => 'From price',
            'duration' => 'Duration',
            'max_guests' => 'Max guests',
            'description' => 'Description',
            'location_description' => 'Location description',
            'highlights' => 'Highlights',
            'included_items' => 'Included items',
            'tour_plan' => 'Tour plan',
            'video_url' => 'Video URL',
            'status' => 'Status',
            'photos' => 'Photos',
            'packages' => 'Packages',
        ];
    }

    /**
     * @return array{compare: array<string, mixed>, apply: array<string, array<string, mixed>>, photos: list<string>, activity: array, currency: string, prices: array}
     */
    private function incomingTourState(Tour $tour): array
    {
        if (! $tour->from_bokun || (int) $tour->bokun_id < 1) {
            throw new BokunException('This tour is not linked to Bókun.');
        }

        $settings = BokunSetting::singleton();

        if (! $settings?->isReady()) {
            throw new BokunException('Bókun is not enabled or credentials are missing.');
        }

        $client = $settings->apiClient();
        $bokunId = (int) $tour->bokun_id;
        $activity = $client->getActivity($bokunId);
        $currency = strtoupper((string) ($activity['defaultCurrency'] ?? $activity['currency'] ?? $settings->currency));
        $start = now()->toDateString();
        $syncDays = max(14, (int) config('services.bokun.sync_availability_days', 120));
        $end = now()->addDays($syncDays)->toDateString();
        $availabilities = [];
        $availabilityFetchOk = false;
        $priceList = [];

        try {
            $availabilities = $client->getAvailabilities($bokunId, $start, $end);
            $availabilityFetchOk = true;
        } catch (\Throwable $e) {
            $this->debug( 'Resync availabilities fetch failed', [
                'bokun_id' => $bokunId,
                'error' => $e->getMessage(),
            ], 'warning');
        }

        try {
            $priceList = $client->getPriceList($bokunId, $start, $end);
        } catch (\Throwable $e) {
            $this->debug( 'Resync price list fetch failed', [
                'bokun_id' => $bokunId,
                'error' => $e->getMessage(),
            ], 'warning');
        }

        $prices = $this->extractPrices($activity, $currency, $availabilities, $priceList);
        $photos = $this->extractPhotos($activity);
        $isActive = $this->isPublished($activity);
        $categoryName = $this->extractCategory($activity);
        $title = trim((string) ($activity['title'] ?? $activity['name'] ?? 'Untitled experience'));
        $rateNames = collect($activity['rates'] ?? [])
            ->map(fn ($rate) => trim((string) ($rate['title'] ?? $rate['name'] ?? '')))
            ->filter()
            ->values()
            ->all();

        $compare = [
            'title' => $title,
            'destination' => $this->extractLocation($activity),
            'category' => $categoryName,
            'from_price' => (int) ($prices['from'] ?? 0),
            'duration' => $this->extractDuration($activity),
            'max_guests' => $this->extractMaxGuests($activity, $availabilities),
            'description' => $this->extractDescription($activity),
            'location_description' => $this->extractLocationDescription($activity),
            'highlights' => $this->extractHighlights($activity),
            'included_items' => $this->extractIncludedItems($activity),
            'tour_plan' => $this->extractTourPlan($activity),
            'video_url' => $this->extractVideo($activity),
            'status' => $isActive ? 'Active' : 'Draft',
            'photos' => $photos,
            'packages' => $rateNames,
        ];

        $apply = [
            'title' => ['title' => $title],
            'destination' => ['location' => $compare['destination']],
            'category' => [],
            'from_price' => array_filter([
                'base_price' => $prices['base'] ?? null,
                'from_price' => $prices['from'] ?? null,
                'adult_price' => $prices['adult'] ?? null,
                'child_price' => $prices['child'] ?? null,
            ], fn ($value) => $value !== null),
            'duration' => ['duration' => $compare['duration']],
            'max_guests' => ['max_guests' => $compare['max_guests']],
            'description' => ['description' => $compare['description']],
            'location_description' => ['location_description' => $compare['location_description']],
            'highlights' => ['highlights' => $compare['highlights']],
            'included_items' => ['included_items' => $compare['included_items']],
            'tour_plan' => ['tour_plan' => $compare['tour_plan']],
            'video_url' => ['video_url' => $compare['video_url']],
            'status' => ['is_active' => $isActive],
            'photos' => $photos !== [] ? ['image' => $photos[0]] : [],
            'packages' => [],
        ];

        return [
            'compare' => $compare,
            'apply' => $apply,
            'photos' => $photos,
            'activity' => $activity,
            'currency' => $currency,
            'prices' => $prices,
            'category_key' => $this->extractCategoryKey($activity),
            'availabilities' => $availabilities,
            'availability_fetch_ok' => $availabilityFetchOk,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function currentTourState(Tour $tour): array
    {
        $tour->loadMissing(['images', 'options']);

        $photos = $tour->images
            ->pluck('image')
            ->filter()
            ->values()
            ->all();

        if ($tour->image && ! in_array($tour->image, $photos, true)) {
            array_unshift($photos, $tour->image);
        }

        return [
            'title' => $tour->title,
            'destination' => $tour->location,
            'category' => $tour->category,
            'from_price' => (int) ($tour->from_price ?: $tour->base_price ?: 0),
            'duration' => $tour->duration,
            'max_guests' => $tour->max_guests,
            'description' => $tour->description,
            'location_description' => $tour->location_description,
            'highlights' => $tour->highlights ?? [],
            'included_items' => $tour->included_items ?? [],
            'tour_plan' => $tour->tour_plan ?? [],
            'video_url' => $tour->video_url,
            'status' => $tour->is_active ? 'Active' : 'Draft',
            'photos' => $photos,
            'packages' => $tour->options
                ->pluck('name')
                ->filter()
                ->values()
                ->all(),
        ];
    }

    private function valuesDiffer(mixed $current, mixed $incoming): bool
    {
        return $this->normalizeCompareValue($current) !== $this->normalizeCompareValue($incoming);
    }

    private function normalizeCompareValue(mixed $value): string
    {
        if (is_array($value)) {
            $normalized = array_map(fn ($item) => $this->normalizeCompareValue($item), array_values($value));

            return json_encode($normalized) ?: '';
        }

        if (is_bool($value)) {
            return $value ? '1' : '0';
        }

        if (is_numeric($value)) {
            return (string) (int) $value;
        }

        return trim((string) $value);
    }

    private function displayValue(string $key, mixed $value): string
    {
        if ($key === 'from_price') {
            return '$'.number_format(((int) $value) / 100, 2);
        }

        if (is_array($value)) {
            if ($value === []) {
                return '—';
            }

            if ($key === 'photos') {
                return count($value).' photo'.(count($value) === 1 ? '' : 's');
            }

            if ($key === 'tour_plan') {
                $labels = array_map(function ($item) {
                    if (! is_array($item)) {
                        return trim((string) $item);
                    }

                    $heading = trim((string) ($item['title'] ?? ''));
                    $details = trim(strip_tags((string) ($item['details'] ?? '')));

                    return trim($heading."\n".Str::limit($details, 160));
                }, $value);

                return implode("\n\n", array_filter($labels)) ?: '—';
            }

            if ($key === 'included_items' || $key === 'highlights' || $key === 'packages') {
                $labels = array_map(function ($item) use ($key) {
                    if (is_array($item)) {
                        $text = trim((string) ($item['text'] ?? $item['title'] ?? $item['name'] ?? ''));
                        if ($key === 'included_items') {
                            return (($item['included'] ?? true) ? '✓ ' : '✗ ').$text;
                        }

                        return $text;
                    }

                    return trim((string) $item);
                }, $value);

                return implode("\n", array_filter($labels)) ?: '—';
            }

            return implode(', ', array_map(fn ($item) => is_scalar($item) ? (string) $item : json_encode($item), $value));
        }

        if ($value === null || $value === '') {
            return '—';
        }

        $limit = in_array($key, ['description', 'location_description'], true) ? 2000 : 180;

        return Str::limit(trim((string) $value), $limit);
    }

    /**
     * Snapshot the synced item and append the matching timeline event. A first sync
     * records the item itself; later syncs only record when something actually changed.
     */
    private function recordSyncHistory(Tour $tour, bool $wasCreated): void
    {
        $this->timeline->record(
            tour: $tour,
            eventType: $wasCreated ? TourTimelineEvent::TYPE_BOKUN_SYNCED : TourTimelineEvent::TYPE_BOKUN_UPDATED,
            actorType: TourTimelineEvent::ACTOR_SYSTEM,
            message: $wasCreated
                ? 'Item synced from Bókun as an inactive draft. Activate it when ready to publish.'
                : 'Item data was updated from Bókun.',
            metadata: ['bokun_id' => $tour->bokun_id],
        );
    }

    public function markFailed(string $message): void
    {
        $this->debug( 'Sync marked failed', ['error' => $message], 'error');

        BokunSetting::singleton()->update([
            'last_sync_status' => BokunSetting::SYNC_FAILED,
            'last_sync_error' => Str::limit($message, 1000),
        ]);
    }

    /**
     * @return array{tour_id: int, created: bool}
     */
    private function upsertActivity(
        array $activity,
        string $fallbackCurrency,
        BokunClient $client,
        bool $withLivePrices = true,
        ?int $bokunAccountId = null,
    ): array {
        $bokunId = (int) ($activity['id'] ?? 0);
        $title = trim((string) ($activity['title'] ?? $activity['name'] ?? 'Untitled experience'));
        $currency = strtoupper((string) ($activity['defaultCurrency'] ?? $activity['currency'] ?? $fallbackCurrency));

        $this->debug( 'Upserting activity', [
            'bokun_id' => $bokunId,
            'title' => $title,
            'currency' => $currency,
            'with_live_prices' => $withLivePrices,
        ]);

        $start = now()->toDateString();
        $syncDays = max(14, (int) config('services.bokun.sync_availability_days', 120));
        $end = now()->addDays($syncDays)->toDateString();
        $availabilities = [];
        $availabilityFetchOk = false;
        $priceList = [];

        if ($withLivePrices) {
            try {
                $this->debug( 'Fetching availabilities', ['bokun_id' => $bokunId, 'start' => $start, 'end' => $end]);
                $availabilities = $client->getAvailabilities($bokunId, $start, $end);
                $availabilityFetchOk = true;
                $this->debug( 'Availabilities fetched', [
                    'bokun_id' => $bokunId,
                    'count' => is_countable($availabilities) ? count($availabilities) : 0,
                ]);
            } catch (\Throwable $e) {
                $availabilities = [];
                $this->debug( 'Availabilities fetch failed', [
                    'bokun_id' => $bokunId,
                    'error' => $e->getMessage(),
                ], 'warning');
            }

            try {
                $this->debug( 'Fetching price list', ['bokun_id' => $bokunId, 'start' => $start, 'end' => $end]);
                $priceList = $client->getPriceList($bokunId, $start, $end);
                $this->debug( 'Price list fetched', [
                    'bokun_id' => $bokunId,
                    'keys' => array_keys(is_array($priceList) ? $priceList : []),
                ]);
            } catch (\Throwable $e) {
                $priceList = [];
                $this->debug( 'Price list fetch failed', [
                    'bokun_id' => $bokunId,
                    'error' => $e->getMessage(),
                ], 'warning');
            }
        }

        $prices = $this->extractPrices($activity, $currency, $availabilities, $priceList);
        $photos = $this->extractPhotos($activity);
        $cover = $photos[0] ?? null;
        $categoryKeys = BokunTransferCategorySupport::collectCategoryKeys($activity);
        $categoryName = $this->extractCategory($activity);
        $category = $categoryName
            ? Category::findOrCreateByName($categoryName, $this->extractCategoryKey($activity))
            : null;

        $existing = Tour::query()->where('bokun_id', $bokunId)
            ->first();

        $isActive = $existing ? (bool) $existing->is_active : false;

        $this->debug( 'Extracted activity fields', [
            'bokun_id' => $bokunId,
            'is_active' => $isActive,
            'category' => $category?->name,
            'from_price' => $prices['from'] ?? null,
            'photo_count' => count($photos),
            'existing_tour_id' => $existing?->id,
        ]);

        $attributes = [
            'title' => $title,
            'location' => $this->extractLocation($activity),
            'location_description' => $this->extractLocationDescription($activity),
            'category' => $category?->name,
            'category_id' => $category?->id,
            'bokun_activity_categories' => $categoryKeys !== [] ? $categoryKeys : null,
            'duration' => $this->extractDuration($activity),
            'max_guests' => $this->extractMaxGuests($activity, $availabilities),
            'min_age' => (int) ($activity['minAge'] ?? $activity['minimumAge'] ?? 0),
            'description' => $this->extractDescription($activity),
            'highlights' => $this->extractHighlights($activity),
            'included_items' => $this->extractIncludedItems($activity),
            'video_url' => $this->extractVideo($activity),
            'currency' => $currency,
            'is_active' => $isActive,
            'from_bokun' => true,
            'experience_id' => (int) ($activity['experienceId'] ?? $activity['experience_id'] ?? $bokunId),
            'bokun_booking_type' => $activity['bookingType'] ?? null,
            'bokun_capacity_type' => $activity['capacityType'] ?? null,
            'bokun_pricing_categories' => $this->extractPricingCategories($activity),
            'bokun_last_synced_at' => now(),
        ];

        if ($bokunAccountId !== null) {
            $attributes['bokun_account_id'] = $bokunAccountId;
        }

        $tourPlan = $this->extractTourPlan($activity);

        if ($tourPlan !== []) {
            $attributes['tour_plan'] = $tourPlan;
        }

        if ($prices['from'] > 0) {
            $attributes['base_price'] = $prices['base'];
            $attributes['from_price'] = $prices['from'];
            $attributes['adult_price'] = $prices['adult'];
            $attributes['child_price'] = $prices['child'];
        }

        if (! $existing) {
            $attributes['slug'] = $this->uniqueSlug($title);
            $attributes['is_featured'] = false;
        }

        if ($cover && (! $existing || ! $existing->image)) {
            $attributes['image'] = $cover;
        }

        $tour = Tour::query()->updateOrCreate(
            [
                'bokun_id' => $bokunId,
            ],
            $attributes
        );

        $this->debug( 'Syncing rates', [
            'bokun_id' => $bokunId,
            'tour_id' => $tour->id,
            'rate_count' => is_countable($activity['rates'] ?? null) ? count($activity['rates']) : 0,
        ]);
        $this->syncRates($tour, $activity, $currency, $prices);

        $this->debug( 'Syncing photos', [
            'bokun_id' => $bokunId,
            'tour_id' => $tour->id,
            'photo_count' => count($photos),
        ]);
        $this->syncPhotos($tour, $photos);

        if (BokunTransferCategorySupport::activityHasTransferCategory($activity)) {
            $this->syncBokunTourLocations($tour, $bokunId, $activity, $client);
        } else {
            $tour->bokunTourLocations()->delete();
        }
        if ($withLivePrices && $availabilityFetchOk) {
            $this->syncTourBokunAvailabilityFromRaw($tour, $bokunId, $activity, $availabilities);
        }

        $wasCreated = $tour->wasRecentlyCreated;
        $this->recordSyncHistory($tour->fresh(), $wasCreated);

        $this->debug( 'Saved tour', [
            'bokun_id' => $bokunId,
            'tour_id' => $tour->id,
            'created' => $wasCreated,
            'location' => $tour->location,
            ]);

        return ['tour_id' => (int) $tour->id, 'created' => $wasCreated];
    }

    private function syncRates(Tour $tour, array $activity, string $currency, array $prices): void
    {
        $rates = $activity['rates'] ?? [];
        $keptIds = [];

        if (! is_array($rates) || $rates === []) {
            $data = [
                'name' => $tour->title.' Package',
                'description' => $tour->description,
                'duration' => $tour->duration,
                'price' => $prices['adult'],
                'currency' => $currency,
                'is_active' => $tour->is_active,
                'min_per_booking' => 1,
                'max_per_booking' => $tour->max_guests,
            ];

            $option = $tour->options()->orderBy('id')->first();
            if ($option) {
                $option->update($data);
                $this->debug( 'Updated default package option', [
                    'tour_id' => $tour->id,
                    'option_id' => $option->id,
                ]);
            } else {
                $created = $tour->options()->create($data);
                $this->debug( 'Created default package option', [
                    'tour_id' => $tour->id,
                    'option_id' => $created->id,
                ]);
            }

            return;
        }

        foreach ($rates as $index => $rate) {
            $rateId = isset($rate['id']) ? (int) $rate['id'] : null;
            $name = trim((string) ($rate['title'] ?? $rate['name'] ?? 'Rate '.($index + 1)));
            $startTimeIds = collect($rate['startTimeIds'] ?? [])
                ->map(fn ($id) => (int) $id)
                ->filter(fn ($id) => $id > 0)
                ->values()
                ->all();
            $pricingCategoryIds = collect($rate['pricingCategoryIds'] ?? [])
                ->map(fn ($id) => (int) $id)
                ->filter(fn ($id) => $id > 0)
                ->values()
                ->all();

            $optionData = [
                'name' => $name,
                'description' => $rate['description'] ?? $rate['excerpt'] ?? null,
                'duration' => $tour->duration,
                'price' => ($rateId && isset($prices['by_rate'][$rateId]))
                    ? $prices['by_rate'][$rateId]
                    : $prices['adult'],
                'currency' => $currency,
                'is_active' => $this->isRateActive($rate, (bool) $tour->is_active),
                'min_per_booking' => $this->extractRateMinGuests($rate),
                'max_per_booking' => $this->extractRateMaxGuests($rate),
                'bokun_start_time_ids' => $startTimeIds !== [] ? $startTimeIds : null,
                'bokun_pricing_category_ids' => $pricingCategoryIds !== [] ? $pricingCategoryIds : null,
            ];

            if ($rateId) {
                $option = $tour->options()->updateOrCreate(
                    ['bokun_rate_id' => $rateId],
                    $optionData
                );
            } else {
                $option = $index === 0
                    ? $tour->options()->whereNull('bokun_rate_id')->orderBy('id')->first()
                    : null;

                if ($option) {
                    $option->update($optionData);
                } else {
                    $option = $tour->options()->updateOrCreate(
                        ['bokun_rate_id' => null],
                        $optionData
                    );
                }
            }

            $keptIds[] = $option->id;
        }

        if ($keptIds !== []) {
            $deleted = $tour->options()->whereNotIn('id', $keptIds)->delete();
            $this->debug( 'Synced activity rates', [
                'tour_id' => $tour->id,
                'kept_option_ids' => $keptIds,
                'deleted_options' => $deleted,
            ]);
        }
    }

    private function syncPhotos(Tour $tour, array $photos): void
    {
        if ($photos === []) {
            $this->debug( 'No photos to sync', ['tour_id' => $tour->id]);

            return;
        }

        $keptIds = [];

        foreach (array_values($photos) as $index => $url) {
            $image = $tour->images()->updateOrCreate(
                ['image' => $url],
                [
                    'alt' => $tour->title,
                    'sort_order' => $index,
                ]
            );
            $keptIds[] = $image->id;
        }

        $deleted = $tour->images()->whereNotIn('id', $keptIds)->delete();
        $this->debug( 'Synced photos', [
            'tour_id' => $tour->id,
            'kept_image_ids' => $keptIds,
            'deleted_images' => $deleted,
        ]);
    }

    private function extractPrices(array $activity, string $currency, array $availabilities = [], array $priceList = []): array
    {
        $rawAmounts = [
            $activity['nextDefaultPrice'] ?? null,
            $activity['defaultPrice'] ?? null,
            $activity['fromPrice'] ?? null,
            $activity['lowestPrice'] ?? null,
            $activity['price'] ?? null,
            $activity['nextPrice'] ?? null,
        ];

        $byRate = [];
        $adultAmounts = [];
        $childAmounts = [];

        foreach ($activity['rates'] ?? [] as $rate) {
            $rateId = isset($rate['id']) ? (int) $rate['id'] : 0;
            $rawAmounts[] = $rate['price'] ?? $rate['amount'] ?? $rate['nextDefaultPrice'] ?? null;

            foreach ($rate['pricePerCategoryUnit'] ?? [] as $unit) {
                $rawAmounts[] = $unit['amount'] ?? $unit;
            }
        }

        foreach ($availabilities as $slot) {
            if (! is_array($slot)) {
                continue;
            }

            foreach ($slot['pricesByRate'] ?? [] as $ratePrice) {
                $rateId = (int) ($ratePrice['activityRateId'] ?? $ratePrice['rateId'] ?? 0);
                $categoryAmounts = [];

                foreach ($ratePrice['pricePerCategoryUnit'] ?? [] as $unit) {
                    $rawAmounts[] = $unit['amount'] ?? $unit;
                    $cents = BokunMoney::toCents($unit['amount'] ?? $unit, $currency);
                    if ($cents > 0) {
                        $categoryAmounts[] = $cents;
                    }
                }

                if (isset($ratePrice['pricePerBooking'])) {
                    $rawAmounts[] = $ratePrice['pricePerBooking'];
                    $cents = BokunMoney::toCents($ratePrice['pricePerBooking'], $currency);
                    if ($cents > 0) {
                        $categoryAmounts[] = $cents;
                    }
                }

                if ($rateId > 0 && $categoryAmounts !== []) {
                    $min = min($categoryAmounts);
                    $byRate[$rateId] = isset($byRate[$rateId]) ? min($byRate[$rateId], $min) : $min;
                }
            }
        }

        $this->collectNestedAmounts($priceList, $rawAmounts);

        $from = BokunMoney::lowestCents($rawAmounts, $currency);
        if ($byRate !== []) {
            $from = $from > 0 ? min($from, min($byRate)) : min($byRate);
        }

        $adultId = $this->pricingCategoryIdFromActivity($activity, ['adult', 'grown']);
        $childId = $this->pricingCategoryIdFromActivity($activity, ['child', 'children', 'kid', 'youth']);

        foreach ($availabilities as $slot) {
            foreach ($slot['pricesByRate'] ?? [] as $ratePrice) {
                foreach ($ratePrice['pricePerCategoryUnit'] ?? [] as $unit) {
                    $categoryId = (int) ($unit['id'] ?? 0);
                    $cents = BokunMoney::toCents($unit['amount'] ?? $unit, $currency);
                    if ($cents < 1) {
                        continue;
                    }
                    if ($adultId && $categoryId === $adultId) {
                        $adultAmounts[] = $cents;
                    }
                    if ($childId && $categoryId === $childId) {
                        $childAmounts[] = $cents;
                    }
                }
            }
        }

        $adult = $adultAmounts !== [] ? min($adultAmounts) : $from;
        $child = $childAmounts !== [] ? min($childAmounts) : $adult;

        return [
            'base' => $from,
            'from' => $from,
            'adult' => $adult,
            'child' => $child,
            'by_rate' => $byRate,
        ];
    }

    private function collectNestedAmounts(mixed $node, array &$rawAmounts): void
    {
        if (! is_array($node)) {
            return;
        }

        $looksLikeAmount = isset($node['amount']) || isset($node['currency']) || isset($node['price']);
        if ($looksLikeAmount) {
            $rawAmounts[] = $node;
        }

        $priceKeys = ['amount', 'price', 'fromPrice', 'lowestPrice', 'defaultPrice', 'nextDefaultPrice', 'value'];

        foreach ($node as $key => $value) {
            if (is_string($key) && in_array($key, $priceKeys, true) && is_numeric($value)) {
                $rawAmounts[] = $value;
            }

            if (is_array($value)) {
                $this->collectNestedAmounts($value, $rawAmounts);
            }
        }
    }

    private function pricingCategoryIdFromActivity(array $activity, array $needles): ?int
    {
        foreach ($activity['pricingCategories'] ?? $activity['priceCategories'] ?? [] as $category) {
            if (! is_array($category)) {
                continue;
            }

            $title = strtolower((string) ($category['title'] ?? $category['name'] ?? ''));
            $ticket = strtolower((string) ($category['ticketCategory'] ?? $category['ticket_category'] ?? ''));

            foreach ($needles as $needle) {
                if (str_contains($title, $needle) || str_contains($ticket, $needle)) {
                    return isset($category['id']) ? (int) $category['id'] : null;
                }
            }
        }

        return null;
    }

    private function extractPhotos(array $activity): array
    {
        $photos = $activity['photos'] ?? $activity['images'] ?? [];
        $urls = [];

        foreach ($photos as $photo) {
            if (is_string($photo) && str_starts_with($photo, 'http')) {
                $urls[] = $photo;
                continue;
            }

            if (! is_array($photo)) {
                continue;
            }

            $url = $photo['originalUrl']
                ?? $photo['original']
                ?? $photo['url']
                ?? ($photo['derived'][0]['url'] ?? null)
                ?? ($photo['derived'][0]['originalUrl'] ?? null);

            if (is_string($url) && $url !== '') {
                $urls[] = $url;
            }
        }

        return array_values(array_unique($urls));
    }

    private function extractLocation(array $activity): ?string
    {
        $startCity = $this->firstStartPointCity($activity);
        $place = is_array($activity['googlePlace'] ?? null) ? $activity['googlePlace'] : [];
        $code = $activity['locationCode'] ?? null;
        $placeCity = $place['city'] ?? null;
        $codeCity = is_array($code)
            ? ($code['name'] ?? $code['location'] ?? null)
            : (is_string($code) ? $code : null);

        $city = $this->resolveCity($startCity, $placeCity, $codeCity);

        if (! $city && is_string($activity['location'] ?? null) && $activity['location'] !== '') {
            $city = $this->normalizeCityName($activity['location']);
        }

        if (! $city && is_array($activity['location'] ?? null)) {
            $city = $this->normalizeCityName(
                $activity['location']['city'] ?? $activity['location']['name'] ?? $activity['location']['title'] ?? null
            );
        }

        if (! $city) {
            return null;
        }

        $country = $place['country']
            ?? $this->countryNameFromCode($place['countryCode'] ?? (is_array($code) ? ($code['country'] ?? null) : null));

        if ($country && ! str_contains(mb_strtolower($city), mb_strtolower($country))) {
            return $city.', '.$country;
        }

        return $city;
    }

    private function extractLocationDescription(array $activity): ?string
    {
        $point = $activity['startPoints'][0] ?? null;

        if (is_array($point)) {
            $address = $point['address'] ?? [];
            if (is_array($address)) {
                $parts = array_filter([
                    $address['addressLine1'] ?? null,
                    $address['addressLine2'] ?? null,
                    $address['city'] ?? null,
                    $address['postalCode'] ?? null,
                    $address['state'] ?? null,
                ], fn ($value) => filled($value));

                if ($parts !== []) {
                    return implode(', ', $parts);
                }
            }

            if (! empty($point['title'])) {
                return (string) $point['title'];
            }
        }

        $place = is_array($activity['googlePlace'] ?? null) ? $activity['googlePlace'] : [];
        if (! empty($place['name'])) {
            return (string) $place['name'];
        }

        $location = $activity['location'] ?? [];
        if (is_array($location)) {
            return $location['description'] ?? $location['address'] ?? null;
        }

        return null;
    }

    private function extractCategory(array $activity): ?string
    {
        $preferred = $this->preferredActivityCategoryEntry($activity);
        if ($preferred !== null) {
            $label = $this->categoryLabel($preferred);
            if ($label) {
                return $label;
            }
        }

        foreach (BokunTransferCategorySupport::categoryEntries($activity) as $category) {
            $label = $this->categoryLabel($category);
            if ($label) {
                return $label;
            }
        }

        $keys = BokunTransferCategorySupport::collectCategoryKeys($activity);
        if (in_array(BokunTransferCategorySupport::KEY, $keys, true)) {
            return $this->humanizeEnum(BokunTransferCategorySupport::KEY);
        }

        if (BokunTransferCategorySupport::activityHasTransferCategory($activity)) {
            return $this->humanizeEnum(BokunTransferCategorySupport::KEY);
        }

        return $this->humanizeEnum($activity['activityType'] ?? null);
    }

    private function extractCategoryKey(array $activity): ?string
    {
        $preferred = $this->preferredActivityCategoryEntry($activity);
        if ($preferred !== null) {
            $key = $this->rawCategoryKey($preferred);
            if ($key) {
                return $key;
            }
        }

        foreach (BokunTransferCategorySupport::categoryEntries($activity) as $category) {
            $key = $this->rawCategoryKey($category);
            if ($key) {
                return $key;
            }
        }

        $type = $activity['activityType'] ?? null;

        return is_string($type) && $type !== ''
            ? strtoupper(str_replace([' ', '-'], '_', $type))
            : null;
    }

    private function preferredActivityCategoryEntry(array $activity): mixed
    {
        foreach (BokunTransferCategorySupport::categoryEntries($activity) as $entry) {
            if (BokunTransferCategorySupport::entryKey($entry) === BokunTransferCategorySupport::KEY) {
                return $entry;
            }
        }

        return null;
    }

    private function rawCategoryKey(mixed $category): ?string
    {
        if (is_string($category) && $category !== '') {
            return strtoupper(str_replace([' ', '-'], '_', $category));
        }

        if (! is_array($category)) {
            return null;
        }

        $key = $category['id'] ?? $category['code'] ?? $category['key'] ?? null;

        return is_string($key) && $key !== ''
            ? strtoupper(str_replace([' ', '-'], '_', $key))
            : null;
    }

    private function categoryLabel(mixed $category): ?string
    {
        if (is_string($category) && $category !== '') {
            return $this->humanizeEnum($category);
        }

        if (! is_array($category)) {
            return null;
        }

        $named = $category['name'] ?? $category['title'] ?? null;
        if (is_string($named) && $named !== '') {
            return $named;
        }

        return $this->humanizeEnum($category['id'] ?? $category['code'] ?? null);
    }

    private function humanizeEnum(mixed $value): ?string
    {
        if (! is_string($value) || $value === '') {
            return null;
        }

        $known = [
            'DAY_TOUR_OR_ACTIVITY' => 'Day Tour',
            'EVENT' => 'Tickets & Events',
            'TRANSPORT' => 'Transfer',
            'MULTI_DAY_TOUR' => 'Multi-Day Tour',
            'TRANSFERS_AND_GROUND_TRANSPORT' => 'Transfers',
            'ARTS_AND_CULTURE' => 'Arts & Culture',
            'MUSEUMS_AND_EXHIBITIONS' => 'Museums & Exhibitions',
        ];

        $key = strtoupper(str_replace([' ', '-'], '_', $value));
        if (isset($known[$key])) {
            return $known[$key];
        }

        $label = str_replace('_AND_', ' & ', $value);
        $label = str_replace(['_', '-'], ' ', $label);

        return Str::title(strtolower($label));
    }

    private function firstStartPointCity(array $activity): ?string
    {
        foreach ($activity['startPoints'] ?? [] as $point) {
            if (! is_array($point)) {
                continue;
            }

            $address = $point['address'] ?? [];
            $city = is_array($address)
                ? ($address['city'] ?? null)
                : null;

            if (filled($city)) {
                return (string) $city;
            }
        }

        return null;
    }

    private function resolveCity(?string $startCity, ?string $placeCity, ?string $codeCity): ?string
    {
        $start = $this->normalizeCityName($startCity);
        $place = $this->normalizeCityName($placeCity);
        $code = $this->normalizeCityName($codeCity);

        if ($start && $place && mb_strtolower($start) !== mb_strtolower($place)) {
            return $start;
        }

        return $place ?: $start ?: $code;
    }

    private function normalizeCityName(?string $city): ?string
    {
        $city = trim((string) $city);
        if ($city === '') {
            return null;
        }

        $map = [
            'roma' => 'Rome',
            'firenze' => 'Florence',
            'napoli' => 'Naples',
            'milano' => 'Milan',
            'venezia' => 'Venice',
            'torino' => 'Turin',
            'genova' => 'Genoa',
            'padova' => 'Padua',
            'città del vaticano' => 'Vatican City',
            'citta del vaticano' => 'Vatican City',
            'vatican' => 'Vatican City',
        ];

        return $map[mb_strtolower($city)] ?? $city;
    }

    private function countryNameFromCode(?string $code): ?string
    {
        $code = strtoupper(trim((string) $code));

        return match ($code) {
            'IT' => 'Italy',
            'FR' => 'France',
            'ES' => 'Spain',
            'DE' => 'Germany',
            'GB', 'UK' => 'United Kingdom',
            'US' => 'United States',
            'VA' => 'Vatican City',
            '' => null,
            default => null,
        };
    }

    private function extractDuration(array $activity): ?string
    {
        if (! empty($activity['durationText'])) {
            return (string) $activity['durationText'];
        }

        $hours = $activity['durationHours'] ?? $activity['duration']['hours'] ?? null;
        $minutes = $activity['durationMinutes'] ?? $activity['duration']['minutes'] ?? null;

        if ($hours || $minutes) {
            $parts = [];
            if ($hours) {
                $parts[] = $hours.' hour'.((int) $hours === 1 ? '' : 's');
            }
            if ($minutes) {
                $parts[] = $minutes.' min';
            }

            return implode(' ', $parts);
        }

        return null;
    }

    private function extractRateMinGuests(array $rate): int
    {
        $min = (int) ($rate['minPerBooking'] ?? $rate['minParticipants'] ?? 1);

        return max(1, $min);
    }

    private function extractRateMaxGuests(array $rate): ?int
    {
        $max = (int) ($rate['maxPerBooking'] ?? $rate['maxParticipants'] ?? 0);

        return $max > 0 ? $max : null;
    }

    private function extractMaxGuests(array $activity, array $availabilities = []): ?int
    {
        $fromRates = [];
        foreach ($activity['rates'] ?? [] as $rate) {
            if (! is_array($rate)) {
                continue;
            }

            $max = (int) ($rate['maxPerBooking'] ?? $rate['maxParticipants'] ?? 0);
            if ($max > 0) {
                $fromRates[] = $max;
            }
        }

        if ($fromRates !== []) {
            return max($fromRates);
        }

        $bookingType = strtoupper((string) ($activity['bookingType'] ?? ''));
        if (str_contains($bookingType, 'PASS')) {
            $pass = (int) ($activity['passCapacity'] ?? $activity['passesAvailable'] ?? 0);
            if ($pass > 0) {
                return $pass;
            }
        }

        $fromSlots = [];
        foreach ($availabilities as $slot) {
            if (! is_array($slot) || ! empty($slot['unlimitedAvailability'])) {
                continue;
            }

            $remaining = (int) ($slot['availabilityCount'] ?? 0);
            $booked = (int) ($slot['bookedParticipants'] ?? 0);
            $total = $remaining + $booked;
            if ($total > 0) {
                $fromSlots[] = $total;
            }
        }

        if ($fromSlots !== []) {
            return max($fromSlots);
        }

        $fallback = $activity['maxPerBooking']
            ?? $activity['maxParticipants']
            ?? $activity['maxParticipantsPerBooking']
            ?? $activity['capacity']
            ?? null;

        return $fallback ? (int) $fallback : null;
    }

    private function extractDescription(array $activity): ?string
    {
        $value = $activity['description']
            ?? $activity['excerpt']
            ?? $activity['shortDescription']
            ?? null;

        return is_string($value) ? $value : null;
    }

    private function extractHighlights(array $activity): array
    {
        $raw = $activity['highlights'] ?? $activity['keyPoints'] ?? $activity['attention'] ?? [];

        if (is_string($raw) && $raw !== '') {
            return $this->splitHtmlListText($raw);
        }

        if (! is_array($raw)) {
            return [];
        }

        return collect($raw)
            ->flatMap(function ($item) {
                if (is_string($item)) {
                    return $this->splitHtmlListText($item);
                }
                if (is_array($item)) {
                    $text = $item['title'] ?? $item['text'] ?? $item['name'] ?? null;

                    return $text ? $this->splitHtmlListText((string) $text) : [];
                }

                return [];
            })
            ->filter()
            ->values()
            ->all();
    }

    private function extractIncludedItems(array $activity): array
    {
        $items = [];

        foreach (['inclusions', 'included', 'includedItems'] as $key) {
            foreach ($this->normalizeInclusionSource($activity[$key] ?? []) as $text) {
                $items[] = ['text' => $text, 'included' => true];
            }
        }

        foreach (['exclusions', 'excluded', 'excludedItems'] as $key) {
            foreach ($this->normalizeInclusionSource($activity[$key] ?? []) as $text) {
                $items[] = ['text' => $text, 'included' => false];
            }
        }

        return $items;
    }

    /**
     * @return list<string>
     */
    private function normalizeInclusionSource(mixed $source): array
    {
        if (is_string($source)) {
            return $this->splitHtmlListText($source);
        }

        if (! is_array($source)) {
            return [];
        }

        $items = [];

        foreach ($source as $item) {
            if (is_string($item)) {
                $items = [...$items, ...$this->splitHtmlListText($item)];
                continue;
            }

            if (! is_array($item)) {
                continue;
            }

            $text = $item['title'] ?? $item['text'] ?? $item['name'] ?? $item['description'] ?? null;
            if ($text) {
                $items = [...$items, ...$this->splitHtmlListText((string) $text)];
            }
        }

        return $items;
    }

    /**
     * Split list-like HTML or plain text into items while keeping inner HTML tags.
     *
     * @return list<string>
     */
    private function splitHtmlListText(string $text): array
    {
        $decoded = html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $decoded = trim($decoded);

        if ($decoded === '') {
            return [];
        }

        if (preg_match_all('/<li\b[^>]*>(.*?)<\/li>/is', $decoded, $matches) && $matches[1] !== []) {
            return $this->cleanHtmlListParts($matches[1]);
        }

        if (preg_match_all('/<p\b[^>]*>(.*?)<\/p>/is', $decoded, $matches) && count($matches[1]) > 1) {
            return $this->cleanHtmlListParts($matches[1]);
        }

        $normalized = preg_replace('/<br\s*\/?>/i', "\n", $decoded) ?? $decoded;
        $parts = preg_split('/[\n\r]+|•|●/u', $normalized) ?: [];

        return $this->cleanHtmlListParts($parts);
    }

    /**
     * @param  list<string>  $parts
     * @return list<string>
     */
    private function cleanHtmlListParts(array $parts): array
    {
        return array_values(array_filter(array_map(function ($part) {
            $part = trim((string) $part);

            if (! str_starts_with($part, '<')) {
                $part = trim((string) preg_replace('/^[\-\*\d\.\)\s]+/u', '', $part));
            }

            if (trim(strip_tags($part)) === '') {
                return null;
            }

            return $part;
        }, $parts)));
    }

    /**
     * Bókun's itinerary lives in `agendaItems`, one entry per stop with a `day`
     * number, title and HTML body. Map it onto the local tour plan rows, keeping
     * Bókun's own ordering.
     *
     * @return list<array{day: string, title: string, details: string}>
     */
    private function extractTourPlan(array $activity): array
    {
        $items = $activity['agendaItems'] ?? [];

        if (! is_array($items) || $items === []) {
            return [];
        }

        return collect($items)
            ->filter(fn ($item) => is_array($item))
            // Single composite key: Collection::sortBy() treats an array of
            // closures as comparators, not key extractors.
            ->sortBy(fn ($item) => sprintf(
                '%05d-%05d',
                (int) ($item['day'] ?? 0),
                (int) ($item['index'] ?? 0),
            ))
            ->map(function ($item) {
                $body = trim((string) ($item['body'] ?? ''));
                $excerpt = trim((string) ($item['excerpt'] ?? ''));

                return [
                    'title' => $this->agendaItemTitle($item),
                    'details' => $body !== '' ? $body : $excerpt,
                ];
            })
            ->filter(fn ($row) => $row['title'] !== '' || $row['details'] !== '')
            ->values()
            ->all();
    }

    /**
     * Bókun often leaves an agenda item's title empty and only fills the stop's
     * location, so fall back to the place name rather than showing a blank step.
     */
    private function agendaItemTitle(array $item): string
    {
        $candidates = [
            $item['title'] ?? null,
            $item['location']['city'] ?? null,
            $item['location']['wholeAddress'] ?? null,
            $item['address'] ?? null,
        ];

        foreach ($candidates as $candidate) {
            $value = trim((string) $candidate);

            if ($value !== '') {
                return $value;
            }
        }

        return '';
    }

    private function extractVideo(array $activity): ?string
    {
        $videos = $activity['videos'] ?? [];
        $first = is_array($videos) ? ($videos[0] ?? null) : null;

        if (is_string($activity['videoUrl'] ?? null)) {
            return $activity['videoUrl'];
        }

        if (is_string($first)) {
            return $first;
        }

        if (is_array($first)) {
            return $first['url'] ?? $first['source'] ?? null;
        }

        return null;
    }

    private function extractPricingCategories(array $activity): array
    {
        $merged = [];
        $apiDefaultCategoryId = null;

        $rememberDefault = function (?array $row) use (&$apiDefaultCategoryId): void {
            if (! is_array($row) || empty($row['id'])) {
                return;
            }

            $isDefault = filter_var(
                $row['defaultCategory']
                    ?? $row['default_category']
                    ?? $row['isDefault']
                    ?? $row['default']
                    ?? false,
                FILTER_VALIDATE_BOOLEAN
            );

            if ($isDefault) {
                $apiDefaultCategoryId = (int) $row['id'];
            }
        };

        $push = function (?array $row) use (&$merged): void {
            $normalized = $this->normalizeSyncedPricingCategory($row);
            if ($normalized === null) {
                return;
            }

            $id = $normalized['id'];
            if (! isset($merged[$id])) {
                $merged[$id] = $normalized;

                return;
            }

            $merged[$id] = $this->mergeSyncedPricingCategory($merged[$id], $normalized);
        };

        foreach ([
            $activity['pricingCategories'] ?? [],
            $activity['priceCategories'] ?? [],
            $activity['availablePricingCategories'] ?? [],
            $activity['allPricingCategories'] ?? [],
        ] as $list) {
            if (! is_array($list)) {
                continue;
            }

            foreach ($list as $row) {
                if (is_array($row)) {
                    $rememberDefault($row);
                }
                $push(is_array($row) ? $row : null);
            }
        }

        foreach ($activity['rates'] ?? [] as $rate) {
            if (! is_array($rate)) {
                continue;
            }

            foreach ($rate['pricingCategories'] ?? [] as $row) {
                if (is_array($row)) {
                    $rememberDefault($row);
                }
                $push(is_array($row) ? $row : null);
            }

            foreach ($rate['pricePerCategoryUnit'] ?? [] as $unit) {
                if (! is_array($unit)) {
                    continue;
                }

                $push([
                    'id' => $unit['id'] ?? $unit['pricingCategoryId'] ?? null,
                    'title' => $unit['title'] ?? $unit['name'] ?? null,
                    'fullTitle' => $unit['fullTitle'] ?? null,
                    'ticketCategory' => $unit['ticketCategory'] ?? $unit['ticket_category'] ?? null,
                    'occupancy' => $unit['occupancy'] ?? 1,
                    'groupSize' => $unit['groupSize'] ?? $unit['group_size'] ?? null,
                    'ageQualified' => $unit['ageQualified'] ?? false,
                    'minAge' => $unit['minAge'] ?? null,
                    'maxAge' => $unit['maxAge'] ?? null,
                    'defaultCategory' => $unit['defaultCategory'] ?? $unit['default_category'] ?? false,
                    'internalUseOnly' => $unit['internalUseOnly'] ?? false,
                ]);
            }

            foreach ($rate['pricingCategoryIds'] ?? [] as $rawId) {
                $id = (int) $rawId;
                if ($id > 0 && ! isset($merged[$id])) {
                    $push(['id' => $id, 'title' => 'Pricing category '.$id]);
                }
            }
        }

        $categories = array_values($merged);
        usort(
            $categories,
            fn (array $a, array $b) => ($b['defaultCategory'] <=> $a['defaultCategory']) ?: ($a['id'] <=> $b['id'])
        );

        if ($apiDefaultCategoryId !== null) {
            foreach ($categories as $index => $row) {
                $categories[$index]['defaultCategory'] = (int) $row['id'] === $apiDefaultCategoryId;
            }
        } elseif ($categories !== [] && ! collect($categories)->contains(fn (array $row) => $row['defaultCategory'])) {
            foreach ($categories as $index => $row) {
                if (strtoupper((string) ($row['ticketCategory'] ?? '')) === 'ADULT') {
                    $categories[$index]['defaultCategory'] = true;
                    break;
                }
            }

            if (! collect($categories)->contains(fn (array $row) => $row['defaultCategory'])) {
                $categories[0]['defaultCategory'] = true;
            }
        }

        return $categories;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function normalizeSyncedPricingCategory(?array $category): ?array
    {
        if (! is_array($category) || empty($category['id'])) {
            return null;
        }

        if (! empty($category['internalUseOnly'])) {
            return null;
        }

        $default = filter_var(
            $category['defaultCategory']
                ?? $category['default_category']
                ?? $category['isDefault']
                ?? $category['default']
                ?? false,
            FILTER_VALIDATE_BOOLEAN
        );

        return [
            'id' => (int) $category['id'],
            'title' => $category['title'] ?? $category['name'] ?? null,
            'fullTitle' => $category['fullTitle'] ?? $category['full_title'] ?? null,
            'ticketCategory' => $category['ticketCategory'] ?? $category['ticket_category'] ?? null,
            'occupancy' => (int) ($category['occupancy'] ?? 1),
            'groupSize' => isset($category['groupSize'])
                ? (int) $category['groupSize']
                : (isset($category['group_size']) ? (int) $category['group_size'] : null),
            'ageQualified' => (bool) ($category['ageQualified'] ?? $category['age_qualified'] ?? false),
            'minAge' => isset($category['minAge']) ? (int) $category['minAge'] : (isset($category['min_age']) ? (int) $category['min_age'] : null),
            'maxAge' => isset($category['maxAge']) ? (int) $category['maxAge'] : (isset($category['max_age']) ? (int) $category['max_age'] : null),
            'defaultCategory' => $default,
        ];
    }

    /**
     * @param  array<string, mixed>  $existing
     * @param  array<string, mixed>  $incoming
     * @return array<string, mixed>
     */
    private function mergeSyncedPricingCategory(array $existing, array $incoming): array
    {
        return [
            'id' => $existing['id'],
            'title' => filled($incoming['title'] ?? null) ? $incoming['title'] : $existing['title'],
            'fullTitle' => filled($incoming['fullTitle'] ?? null) ? $incoming['fullTitle'] : $existing['fullTitle'],
            'ticketCategory' => filled($incoming['ticketCategory'] ?? null)
                ? $incoming['ticketCategory']
                : $existing['ticketCategory'],
            'occupancy' => (int) ($incoming['occupancy'] ?? $existing['occupancy'] ?? 1),
            'groupSize' => $incoming['groupSize'] ?? $existing['groupSize'],
            'ageQualified' => (bool) ($incoming['ageQualified'] ?? $existing['ageQualified'] ?? false),
            'minAge' => $incoming['minAge'] ?? $existing['minAge'],
            'maxAge' => $incoming['maxAge'] ?? $existing['maxAge'],
            'defaultCategory' => (bool) (($existing['defaultCategory'] ?? false) || ($incoming['defaultCategory'] ?? false)),
        ];
    }

    private function isPublished(array $activity): bool
    {
        if (! empty($activity['box']) || ! empty($activity['boxed'])) {
            return false;
        }

        $visibility = strtoupper((string) ($activity['marketplaceVisibilityType'] ?? ''));
        if (in_array($visibility, ['HIDDEN', 'NONE', 'UNLISTED', 'PRIVATE'], true)) {
            return false;
        }

        // Booking API often returns published=false even for live catalog products.
        // Products returned by vendor search are sellable; PUBLIC + lastPublished means Active.
        if ($visibility === 'PUBLIC' || filled($activity['lastPublished'] ?? null) || ! empty($activity['inventoryLocal'])) {
            return true;
        }

        if (array_key_exists('published', $activity)) {
            return filter_var($activity['published'], FILTER_VALIDATE_BOOLEAN);
        }

        return true;
    }

    private function isRateActive(array $rate, bool $tourActive): bool
    {
        if (! $tourActive) {
            return false;
        }

        foreach (['published', 'active', 'isActive'] as $key) {
            if (array_key_exists($key, $rate)) {
                return filter_var($rate[$key], FILTER_VALIDATE_BOOLEAN);
            }
        }

        return true;
    }

    private function uniqueSlug(string $title): string
    {
        $baseSlug = Str::slug($title) ?: 'bokun-tour';
        $slug = $baseSlug;
        $counter = 1;

        while (Tour::query()->where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.$counter;
            $counter++;
        }

        return $slug;
    }

    private function syncBokunTourLocations(Tour $tour, int $bokunId, array $activity, BokunClient $client): void
    {
        $rows = $this->collectSyncTransferPlaces($client, $bokunId, $activity);
        $now = now();

        $tour->bokunTourLocations()->delete();

        foreach ($rows as $row) {
            $placeType = (string) ($row['place_type'] ?? 'pickup');
            $placeId = $row['bokun_pickup_place_id'] ?? null;
            $location = (string) ($row['location'] ?? '');
            if ($location === '') {
                continue;
            }

            $tour->bokunTourLocations()->create([
                'bokun_id' => $bokunId,
                'place_type' => $placeType,
                'bokun_pickup_place_id' => $placeId,
                'location' => $location,
                'title' => $row['title'] ?? null,
                'address' => $row['address'] ?? null,
                'is_active' => true,
                'synced_at' => $now,
            ]);
        }
    }

    /**
     * Same source as tour detail checkout: Bókun pickup-places API (not tours.location).
     *
     * @return list<array{bokun_pickup_place_id: int|null, location: string}>
     */
    /**
     * @return list<array{
     *   place_type: string,
     *   bokun_pickup_place_id: int|null,
     *   location: string,
     *   title?: string,
     *   address?: string|null
     * }>
     */
    private function collectSyncTransferPlaces(BokunClient $client, int $bokunId, array $activity): array
    {
        $rows = [];

        if (BokunTransferCategorySupport::activityHasTransferCategory($activity)) {
            try {
                $payload = $client->getPickupPlaces($bokunId);
                foreach (['pickup' => $payload['pickupPlaces'] ?? [], 'dropoff' => $payload['dropoffPlaces'] ?? []] as $type => $places) {
                    foreach ($places as $place) {
                        if (! is_array($place)) {
                            continue;
                        }

                        $mapped = $this->mapBokunPlaceRow($place, $type);
                        if ($mapped !== null) {
                            $rows[] = $mapped;
                        }
                    }
                }
            } catch (\Throwable $e) {
                $this->debug('Pickup places fetch failed', [
                    'bokun_id' => $bokunId,
                    'error' => $e->getMessage(),
                ], 'warning');
            }
        }

        if ($rows !== []) {
            return $this->uniqueTransferPlaceRows($rows);
        }

        return [];
    }

    /**
     * @param  array<string, mixed>  $place
     * @return array{place_type: string, bokun_pickup_place_id: int, location: string, title: string, address: string|null}|null
     */
    private function mapBokunPlaceRow(array $place, string $placeType): ?array
    {
        $placeId = (int) ($place['id'] ?? $place['placeId'] ?? 0);
        if ($placeId < 1) {
            return null;
        }

        $title = trim((string) ($place['title'] ?? $place['name'] ?? 'Place '.$placeId));
        $location = is_array($place['location'] ?? null) ? $place['location'] : [];
        $address = $location['wholeAddress'] ?? $location['address'] ?? null;
        if (is_string($address)) {
            $address = trim($address);
        } else {
            $address = null;
        }

        $label = filled($address) ? $title.' — '.$address : $title;

        return [
            'place_type' => $placeType,
            'bokun_pickup_place_id' => $placeId,
            'location' => $label,
            'title' => $title,
            'address' => $address,
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @return list<array<string, mixed>>
     */
    private function uniqueTransferPlaceRows(array $rows): array
    {
        $seen = [];
        $out = [];

        foreach ($rows as $row) {
            $type = (string) ($row['place_type'] ?? 'pickup');
            $key = $row['bokun_pickup_place_id'] !== null
                ? $type.':id:'.$row['bokun_pickup_place_id']
                : $type.':loc:'.mb_strtolower((string) $row['location']);

            if (isset($seen[$key])) {
                continue;
            }

            $seen[$key] = true;
            $out[] = $row;
        }

        return $out;
    }

    /**
     * After a live availability fetch (tour detail, etc.): replace DB dates, transfer slots, and pickup/dropoff places.
     *
     * @param  list<array<string, mixed>>  $availabilities
     */
    public function persistTourCatalogFromAvailabilityFetch(
        Tour $tour,
        array $activity,
        array $availabilities,
        string $windowStart,
        string $windowEnd,
        BokunClient $client,
    ): void {
        $bokunId = (int) $tour->bokun_id;
        if ($bokunId < 1) {
            return;
        }

        if (BokunTransferCategorySupport::activityHasTransferCategory($activity)) {
            $this->syncBokunTourLocations($tour, $bokunId, $activity, $client);
        }

        $this->syncTourBokunAvailabilityFromRaw(
            $tour,
            $bokunId,
            $activity,
            $availabilities,
            $windowStart,
            $windowEnd,
        );
    }

    /**
     * Replace stored bookable dates (and transfer slots) from the latest Bókun availability payload.
     *
     * @param  list<array<string, mixed>>  $availabilities
     */
    private function syncTourBokunAvailabilityFromRaw(
        Tour $tour,
        int $bokunId,
        array $activity,
        array $availabilities,
        ?string $availabilityWindowStart = null,
        ?string $availabilityWindowEnd = null,
    ): void {
        $this->syncBokunTourAvailableDates($tour, $bokunId, $availabilities);

        if (! BokunTransferCategorySupport::activityHasTransferCategory($activity)) {
            return;
        }

        if ($availabilities === []) {
            $this->transferAvailabilitySync->clearTour($tour);

            return;
        }

        $syncDays = max(14, (int) config('services.bokun.sync_availability_days', 120));
        $start = $availabilityWindowStart ?? now()->toDateString();
        $end = $availabilityWindowEnd ?? now()->addDays($syncDays)->toDateString();
        $this->transferAvailabilitySync->syncTour(
            $tour,
            $bokunId,
            $availabilities,
            $start,
            $end,
        );
    }

    /**
     * @param  list<array<string, mixed>>  $availabilities
     */
    private function syncBokunTourAvailableDates(Tour $tour, int $bokunId, array $availabilities): void
    {
        $dates = $this->extractBookableDatesFromRaw($availabilities);
        $tour->bokunTourAvailableDates()->delete();

        foreach ($dates as $date) {
            $tour->bokunTourAvailableDates()->create([
                'bokun_id' => $bokunId,
                'date' => $date,
            ]);
        }
    }

    /**
     * @return list<string>
     */
    private function collectSyncLocations(array $activity): array
    {
        $locations = [];
        $primary = $this->extractLocation($activity);
        if ($primary) {
            $locations[] = $primary;
        }

        foreach ($activity['startPoints'] ?? [] as $point) {
            if (! is_array($point)) {
                continue;
            }

            $address = $point['address'] ?? [];
            $city = is_array($address) ? ($address['city'] ?? null) : null;
            if (! filled($city)) {
                continue;
            }

            $city = $this->normalizeCityName((string) $city);
            if (! $city) {
                continue;
            }

            $country = is_array($address)
                ? ($address['country'] ?? $this->countryNameFromCode($address['countryCode'] ?? null))
                : null;

            $label = $country && ! str_contains(mb_strtolower($city), mb_strtolower((string) $country))
                ? $city.', '.$country
                : $city;

            $locations[] = $label;
        }

        return array_values(array_unique(array_filter($locations)));
    }

    /**
     * @param  list<array<string, mixed>>  $raw
     * @return list<string>
     */
    private function extractBookableDatesFromRaw(array $raw): array
    {
        $dates = [];

        foreach ($raw as $item) {
            if (! is_array($item) || ! empty($item['unavailable'])) {
                continue;
            }

            $date = $this->availabilityDateString($item['date'] ?? $item['localizedDate'] ?? null);
            if (! $date) {
                continue;
            }

            $soldOut = (bool) ($item['soldOut'] ?? false);
            $unlimited = (bool) ($item['unlimitedAvailability'] ?? false);
            $count = (int) ($item['availabilityCount'] ?? 0);

            if ($soldOut || (! $unlimited && $count < 1)) {
                continue;
            }

            if (! BokunPublicBookingHorizon::isBookableDay($date)) {
                continue;
            }

            $dates[$date] = $date;
        }

        return array_values($dates);
    }

    private function availabilityDateString(mixed $value): ?string
    {
        if (is_numeric($value)) {
            $ts = (int) $value;
            if ($ts > 10_000_000_000) {
                return \Carbon\Carbon::createFromTimestampMs($ts)->toDateString();
            }

            return \Carbon\Carbon::createFromTimestamp($ts)->toDateString();
        }

        if (is_string($value) && preg_match('/^(\d{4}-\d{2}-\d{2})/', $value, $matches)) {
            return $matches[1];
        }

        return null;
    }

    private function debug(string $message, array $context = [], string $level = 'info'): void
    {
        Log::{$level}('[bokun-sync] '.$message, $context);
    }
}
