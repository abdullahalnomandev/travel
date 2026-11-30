<?php

namespace Tests\Feature;

use App\Jobs\SyncBokunToursJob;
use App\Models\BokunAccount;
use App\Models\BokunSetting;
use App\Models\BokunSyncRun;
use App\Models\Tour;
use App\Models\User;
use App\Services\Bokun\BokunSyncManager;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class BokunSyncRunTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'role' => 'admin',
            'is_owner' => true,
            'permissions' => ['tours'],
        ]);

        BokunSetting::query()->create(['id' => 1, 'currency' => 'USD']);

        BokunAccount::query()->create([
            'name' => 'Test',
            'access_key' => 'test-access',
            'secret_key' => 'test-secret',
            'currency' => 'USD',
        ]);
    }

    private function fakeBokun(array $ids): void
    {
        Http::fake([
            '*/activity.json/search*' => Http::response([
                'items' => array_map(fn ($id) => ['id' => $id], $ids),
                'totalHits' => count($ids),
            ]),
            '*/activity.json/*/availabilities*' => Http::response([]),
            '*/activity.json/*/price-list*' => Http::response([]),
            '*/activity.json/*' => function ($request) {
                preg_match('#/activity\.json/(\d+)#', $request->url(), $matches);
                $id = (int) ($matches[1] ?? 0);

                return Http::response([
                    'id' => $id,
                    'title' => 'Synced tour '.$id,
                    'excerpt' => 'A tour',
                    'activityCategories' => ['DAY_TRIP'],
                ]);
            },
        ]);
    }

    public function test_starting_a_sync_returns_immediately_and_queues_a_job(): void
    {
        Queue::fake();

        $response = $this->actingAs($this->admin)->postJson('/api/admin/bokun/sync');

        $response->assertStatus(202);
        $response->assertJsonPath('started', true);
        $response->assertJsonPath('data.status', BokunSyncRun::STATUS_QUEUED);

        Queue::assertPushed(SyncBokunToursJob::class, 1);
        $this->assertDatabaseCount('bokun_sync_runs', 1);
    }

    public function test_sync_creates_inactive_draft_tours(): void
    {
        $this->fakeBokun([101, 102]);

        $manager = app(BokunSyncManager::class);
        ['run' => $run] = $manager->start($this->admin);
        (new SyncBokunToursJob($run->id))->handle(app(\App\Services\Bokun\BokunTourSyncService::class), $manager);

        $this->assertDatabaseCount('tours', 2);
        $this->assertTrue(Tour::query()->where('bokun_id', 101)->value('is_active') === false);
    }
}
