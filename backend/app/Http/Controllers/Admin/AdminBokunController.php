<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\BokunSyncRunResource;
use App\Models\BokunAccount;
use App\Models\BokunSetting;
use App\Models\BokunSyncEvent;
use App\Models\BokunSyncRun;
use App\Services\Bokun\BokunClient;
use App\Services\Bokun\BokunException;
use App\Services\Bokun\BokunSyncManager;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AdminBokunController extends Controller
{
    public function __construct(private readonly BokunSyncManager $syncManager) {}

    public function show(): JsonResponse
    {
        $settings = BokunSetting::singleton();
        $settings->releaseStaleSync();

        $accounts = BokunAccount::query()->orderBy('id')->get();

        return response()->json([
            'data' => [
                'accounts' => $accounts->map(fn (BokunAccount $account) => $this->formatAccount($account))->values(),
                'is_configured' => $settings->isReady(),
                'last_synced_at' => $settings->last_synced_at?->toIso8601String(),
                'last_sync_status' => $settings->last_sync_status,
                'last_sync_error' => $settings->last_sync_error,
                'last_sync_created' => (int) $settings->last_sync_created,
                'last_sync_updated' => (int) $settings->last_sync_updated,
                'last_sync_new_count' => count($settings->last_sync_new_tour_ids ?? []),
            ],
        ]);
    }

    public function test(Request $request): JsonResponse
    {
        $account = null;

        if ($request->filled('account_id')) {
            $account = BokunAccount::query()->find($request->integer('account_id'));
        }

        $settings = BokunSetting::singleton();

        $accessKey = $request->input('access_key')
            ?: $account?->access_key;
        $secretKey = $request->input('secret_key')
            ?: $account?->secret_key
            ?: ($account ? null : $settings->secret_key);
        $currency = strtoupper((string) (
            $account?->currency
            ?: $settings->currency
            ?: 'USD'
        ));

        if (! $accessKey || ! $secretKey) {
            return response()->json([
                'message' => 'Access key and secret key are required to test the connection.',
            ], 422);
        }

        try {
            $client = new BokunClient($accessKey, $secretKey, $currency);
            $result = $client->ping();
            $total = $result['totalHits'] ?? $result['total'] ?? count($result['items'] ?? $result['results'] ?? []);
        } catch (BokunException $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to connect to Bókun.',
            ], $e->status >= 400 ? $e->status : 422);
        }

        return response()->json([
            'message' => 'Connected to Bókun successfully.',
            'data' => [
                'ok' => true,
                'activity_count' => (int) $total,
            ],
        ]);
    }

    public function sync(Request $request): JsonResponse
    {
        Log::info('[bokun-sync] HTTP sync requested by admin', ['user_id' => $request->user()->id]);

        BokunSetting::singleton();

        $accountIds = [];

        if ($request->has('account_ids')) {
            $validated = $request->validate([
                'account_ids' => ['required', 'array', 'min:1'],
                'account_ids.*' => ['integer'],
            ]);
            $accountIds = $validated['account_ids'];
        }

        try {
            ['run' => $run, 'started' => $started] = $this->syncManager->start($request->user(), 'manual', $accountIds);
        } catch (BokunException $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to start the Bókun sync.',
            ], $e->status >= 400 ? $e->status : 422);
        }

        return response()->json([
            'message' => $started
                ? 'Bókun sync started. You can keep working while it runs.'
                : 'A Bókun sync is already running.',
            'started' => $started,
            'data' => new BokunSyncRunResource($run),
        ], $started ? 202 : 200);
    }

    public function syncStatus(Request $request): JsonResponse
    {
        $run = $this->syncManager->latestRun();

        if (! $run) {
            return response()->json([
                'data' => null,
                'meta' => ['has_active_sync' => false],
            ]);
        }

        $afterId = $request->integer('after_event_id');

        $events = BokunSyncEvent::query()
            ->where('sync_run_id', $run->id)
            ->when($afterId > 0, fn ($query) => $query->where('id', '>', $afterId))
            ->orderBy('id')
            ->limit(200)
            ->get();

        $run->setRelation('events', $events);

        return response()->json([
            'data' => new BokunSyncRunResource($run),
            'meta' => [
                'has_active_sync' => $run->isActive(),
                'last_event_id' => $events->last()?->id ?? $afterId,
            ],
        ]);
    }

    public function stopSync(Request $request): JsonResponse
    {
        $run = $this->syncManager->activeRun();

        if (! $run) {
            return response()->json(['message' => 'No sync is currently running.'], 422);
        }

        try {
            $run = $this->syncManager->requestStop($run, $request->user());
        } catch (BokunException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'message' => 'Stopping the sync. Everything already synced will be kept.',
            'data' => new BokunSyncRunResource($run),
        ]);
    }

    public function syncHistory(Request $request): JsonResponse
    {
        $runs = BokunSyncRun::query()
            ->with('triggeredBy:id,name')
            ->latest('id')
            ->paginate(Pagination::perPage($request, 10));

        return response()->json([
            'data' => BokunSyncRunResource::collection($runs->items())->resolve($request),
            'meta' => [
                'current_page' => $runs->currentPage(),
                'last_page' => $runs->lastPage(),
                'per_page' => $runs->perPage(),
                'total' => $runs->total(),
            ],
        ]);
    }

    private function formatAccount(BokunAccount $account): array
    {
        $primaryId = BokunAccount::primary()?->id;

        return [
            'id' => $account->id,
            'name' => $account->name,
            'access_key' => $account->access_key,
            'has_secret_key' => $account->hasSecretKeyStored(),
            'currency' => 'USD',
            'is_active' => (bool) $account->is_active,
            'archived_at' => $account->archived_at?->toIso8601String(),
            'is_primary' => $primaryId === $account->id,
        ];
    }
}
