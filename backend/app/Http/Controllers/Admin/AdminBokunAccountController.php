<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BokunAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminBokunAccountController extends Controller
{
    public function index(): JsonResponse
    {
        $accounts = BokunAccount::query()->orderBy('id')->get();

        return response()->json([
            'data' => $accounts->map(fn (BokunAccount $account) => $this->format($account))->values(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'access_key' => ['required', 'string', 'max:255'],
            'secret_key' => ['required', 'string', 'max:255'],
            'currency' => ['nullable', 'string', 'size:3'],
        ]);

        $account = BokunAccount::query()->create([
            'name' => $validated['name'],
            'access_key' => $validated['access_key'],
            'secret_key' => $validated['secret_key'],
            'currency' => strtoupper($validated['currency'] ?? 'USD'),
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'Bókun account created.',
            'data' => $this->format($account),
        ], 201);
    }

    public function update(Request $request, BokunAccount $bokunAccount): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'access_key' => ['sometimes', 'required', 'string', 'max:255'],
            'secret_key' => ['nullable', 'string', 'max:255'],
            'currency' => ['nullable', 'string', 'size:3'],
        ]);

        if (array_key_exists('name', $validated)) {
            $bokunAccount->name = $validated['name'];
        }

        if (array_key_exists('access_key', $validated)) {
            $bokunAccount->access_key = $validated['access_key'];
        }

        if (! empty($validated['secret_key'])) {
            $bokunAccount->secret_key = $validated['secret_key'];
        }

        if (array_key_exists('currency', $validated)) {
            $bokunAccount->currency = strtoupper($validated['currency'] ?? 'USD');
        }

        $bokunAccount->save();

        return response()->json([
            'message' => 'Bókun account updated.',
            'data' => $this->format($bokunAccount->fresh()),
        ]);
    }

    public function archive(BokunAccount $bokunAccount): JsonResponse
    {
        if (! $bokunAccount->is_active) {
            return response()->json([
                'message' => 'This account is already archived.',
                'data' => $this->format($bokunAccount),
            ]);
        }

        if (BokunAccount::activeCount() <= 1) {
            return response()->json([
                'message' => 'At least one active Bókun account is required.',
            ], 422);
        }

        $bokunAccount->archive();

        return response()->json([
            'message' => 'Bókun account archived.',
            'data' => $this->format($bokunAccount->fresh()),
        ]);
    }

    public function restore(BokunAccount $bokunAccount): JsonResponse
    {
        if ($bokunAccount->is_active) {
            return response()->json([
                'message' => 'This account is already active.',
                'data' => $this->format($bokunAccount),
            ]);
        }

        $bokunAccount->restore();

        return response()->json([
            'message' => 'Bókun account restored.',
            'data' => $this->format($bokunAccount->fresh()),
        ]);
    }

    public function sync(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'accounts' => ['required', 'array', 'min:1'],
            'accounts.*.id' => ['nullable', 'integer'],
            'accounts.*.name' => ['required', 'string', 'max:120'],
            'accounts.*.access_key' => ['required', 'string', 'max:255'],
            'accounts.*.secret_key' => ['nullable', 'string', 'max:255'],
        ]);

        foreach (array_values($validated['accounts']) as $row) {
            $account = null;

            if (! empty($row['id'])) {
                $account = BokunAccount::query()->find($row['id']);
            }

            if (! $account) {
                $account = new BokunAccount(['is_active' => true]);
            }

            $account->name = $row['name'];
            $account->access_key = $row['access_key'];
            $account->currency = 'USD';

            if (! empty($row['secret_key'])) {
                $account->secret_key = $row['secret_key'];
            } elseif (! $account->exists) {
                return response()->json([
                    'message' => 'Secret key is required for new accounts.',
                ], 422);
            }

            $account->save();
        }

        $accounts = BokunAccount::query()->orderBy('id')->get();

        return response()->json([
            'message' => 'Bókun accounts saved.',
            'data' => $accounts->map(fn (BokunAccount $account) => $this->format($account))->values(),
        ]);
    }

    private function format(BokunAccount $account): array
    {
        return [
            'id' => $account->id,
            'name' => $account->name,
            'access_key' => $account->access_key,
            'has_secret_key' => filled($account->getRawOriginal('secret_key')),
            'currency' => $account->currency ?: 'USD',
            'is_active' => (bool) $account->is_active,
            'archived_at' => $account->archived_at?->toIso8601String(),
            'is_primary' => BokunAccount::primary()?->id === $account->id,
        ];
    }
}
