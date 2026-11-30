<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminRoleResource;
use App\Models\AdminRole;
use App\Support\AdminPermissions;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class AdminRoleController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $roles = AdminRole::query()
            ->withCount('managers')
            ->orderBy('name')
            ->paginate(Pagination::perPage($request));

        return AdminRoleResource::collection($roles);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatedRoleData($request);

        $role = AdminRole::create($data);

        return response()->json([
            'message' => 'Role created successfully.',
            'role' => new AdminRoleResource($role),
        ], 201);
    }

    public function show(AdminRole $role): AdminRoleResource
    {
        $role->loadCount('managers');

        return new AdminRoleResource($role);
    }

    public function update(Request $request, AdminRole $role): JsonResponse
    {
        $data = $this->validatedRoleData($request, $role);

        $role->update($data);

        $this->syncManagersPermissions($role);

        return response()->json([
            'message' => 'Role updated successfully.',
            'role' => new AdminRoleResource($role->fresh()->loadCount('managers')),
        ]);
    }

    public function destroy(AdminRole $role): JsonResponse
    {
        if ($role->managers()->exists()) {
            return response()->json([
                'message' => 'Cannot delete a role that is assigned to managers.',
            ], 422);
        }

        $role->delete();

        return response()->json([
            'message' => 'Role deleted successfully.',
        ]);
    }

    public function toggleStatus(AdminRole $role): JsonResponse
    {
        $role->update([
            'status' => $role->status === 'Active' ? 'Inactive' : 'Active',
        ]);

        return response()->json([
            'message' => 'Role status updated successfully.',
            'role' => new AdminRoleResource($role->fresh()->loadCount('managers')),
        ]);
    }

    private function validatedRoleData(Request $request, ?AdminRole $role = null): array
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('admin_roles', 'name')->ignore($role?->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'permissions' => ['required', 'array', 'min:1'],
            'permissions.*' => ['string', Rule::in(AdminPermissions::ALL)],
            'status' => ['nullable', 'string', Rule::in(['Active', 'Inactive'])],
        ]);

        return [
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'permissions' => AdminPermissions::validate($data['permissions']),
            'status' => $data['status'] ?? $role?->status ?? 'Active',
        ];
    }

    private function syncManagersPermissions(AdminRole $role): void
    {
        $role->managers()->update([
            'permissions' => $role->permissions,
        ]);
    }
}
