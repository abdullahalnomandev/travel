<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AdminRole extends Model
{
    protected $fillable = [
        'name',
        'description',
        'permissions',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'permissions' => 'array',
        ];
    }

    public function managers(): HasMany
    {
        return $this->hasMany(User::class, 'admin_role_id')
            ->where('role', 'manager');
    }
}
