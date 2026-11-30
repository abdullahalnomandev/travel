<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminManagerResource;
use App\Models\AdminRole;
use App\Models\User;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminManagerController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $managers = User::query()
            ->with('adminRole')
            ->where('role', 'manager')
            ->orderBy('name')
            ->paginate(Pagination::perPage($request));

        return AdminManagerResource::collection($managers);
    }

    public function show(User $manager): AdminManagerResource
    {
        $this->ensureManagerAccount($manager);

        $manager->load('adminRole');

        return new AdminManagerResource($manager);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'status' => ['nullable', 'string', Rule::in(['Active', 'Inactive'])],
            'admin_role_id' => ['required', 'integer', 'exists:admin_roles,id'],
        ]);

        $role = AdminRole::query()
            ->where('id', $data['admin_role_id'])
            ->where('status', 'Active')
            ->first();

        if (! $role) {
            return response()->json([
                'message' => 'Selected role is not available.',
                'errors' => [
                    'admin_role_id' => ['Selected role is not available.'],
                ],
            ], 422);
        }

        $plainPassword = Str::password(12, letters: true, numbers: true, symbols: false);

        $manager = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $plainPassword,
            'role' => 'manager',
            'admin_role_id' => $role->id,
            'permissions' => $role->permissions,
            'status' => $data['status'] ?? 'Active',
            'is_owner' => false,
        ]);

        $manager->load('adminRole');

        return response()->json([
            'message' => 'Manager created successfully.',
            'manager' => new AdminManagerResource($manager),
            'password' => $plainPassword,
        ], 201);
    }

    public function update(Request $request, User $manager): JsonResponse
    {
        $this->ensureManagerAccount($manager);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($manager->id),
            ],
            'status' => ['sometimes', 'required', 'string', Rule::in(['Active', 'Inactive'])],
            'admin_role_id' => ['sometimes', 'required', 'integer', 'exists:admin_roles,id'],
        ]);

        $updates = collect($data)->except('admin_role_id')->all();

        if (array_key_exists('admin_role_id', $data)) {
            $role = AdminRole::query()->findOrFail($data['admin_role_id']);
            $updates['admin_role_id'] = $role->id;
            $updates['permissions'] = $role->permissions;
        }

        $manager->update($updates);

        return response()->json([
            'message' => 'Manager updated successfully.',
            'manager' => new AdminManagerResource($manager->fresh()->load('adminRole')),
        ]);
    }

    public function destroy(User $manager): JsonResponse
    {
        $this->ensureManagerAccount($manager);

        $manager->tokens()->delete();
        $manager->delete();

        return response()->json([
            'message' => 'Manager removed successfully.',
        ]);
    }

    public function toggleStatus(User $manager): JsonResponse
    {
        $this->ensureManagerAccount($manager);

        $manager->update([
            'status' => $manager->status === 'Active' ? 'Inactive' : 'Active',
        ]);

        if ($manager->status === 'Inactive') {
            $manager->tokens()->delete();
        }

        return response()->json([
            'message' => 'Manager status updated successfully.',
            'manager' => new AdminManagerResource($manager->fresh()->load('adminRole')),
        ]);
    }

    public function regeneratePassword(User $manager): JsonResponse
    {
        $this->ensureManagerAccount($manager);

        $plainPassword = Str::password(12, letters: true, numbers: true, symbols: false);

        $manager->update([
            'password' => $plainPassword,
        ]);

        $manager->tokens()->delete();

        return response()->json([
            'message' => 'Password regenerated successfully.',
            'manager' => new AdminManagerResource($manager->fresh()->load('adminRole')),
            'password' => $plainPassword,
        ]);
    }

    public function changePassword(Request $request, User $manager): JsonResponse
    {
        $this->ensureManagerAccount($manager);

        $data = $request->validate([
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $manager->update([
            'password' => $data['password'],
        ]);

        $manager->tokens()->delete();

        return response()->json([
            'message' => 'Manager password updated successfully.',
            'manager' => new AdminManagerResource($manager->fresh()->load('adminRole')),
            'password' => $data['password'],
        ]);
    }

    public function impersonate(Request $request, User $manager): JsonResponse
    {
        $admin = $request->user();

        if (! $admin?->isAdmin()) {
            return response()->json([
                'message' => 'Only admins can log in as managers.',
            ], 403);
        }

        $this->ensureManagerAccount($manager);

        if ($manager->status !== 'Active') {
            return response()->json([
                'message' => 'Cannot log in as an inactive manager.',
            ], 422);
        }

        $manager->load('adminRole');
        $minutes = config('sanctum.expiration');
        $expiresAt = $minutes ? now()->addMinutes((int) $minutes) : null;
        $token = $manager->createToken('impersonation_token', ['*'], $expiresAt)->plainTextToken;

        return response()->json([
            'message' => 'Logged in as manager successfully.',
            'user' => $manager->toAuthArray(),
            'token' => $token,
            'impersonation' => [
                'admin' => $admin->only(['id', 'name', 'email', 'role']),
            ],
        ]);
    }

    private function ensureManagerAccount(User $user): void
    {
        if ($user->role !== 'manager') {
            abort(404, 'Manager not found.');
        }
    }
}
