<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminManagerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $permissions = $this->adminRole?->permissions ?? $this->permissions ?? [];

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'status' => $this->status,
            'admin_role_id' => $this->admin_role_id,
            'role' => $this->whenLoaded('adminRole', fn () => [
                'id' => $this->adminRole->id,
                'name' => $this->adminRole->name,
                'permissions' => $this->adminRole->permissions ?? [],
                'status' => $this->adminRole->status,
            ]),
            'role_name' => $this->adminRole?->name,
            'permissions' => $permissions,
            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}
