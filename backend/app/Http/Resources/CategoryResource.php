<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'bokun_key' => $this->bokun_key,
            'from_bokun' => filled($this->bokun_key),
            'is_active' => (bool) $this->is_active,
            'status' => $this->is_active ? 'Active' : 'Draft',
            'tours_count' => (int) ($this->tours_count ?? 0),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
