<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdminSetting extends Model
{
    protected $fillable = [
        'general',
        'business',
        'payments',
        'notifications',
        'security',
        'seo',
    ];

    protected function casts(): array
    {
        return [
            'general' => 'array',
            'business' => 'array',
            'payments' => 'array',
            'notifications' => 'array',
            'security' => 'array',
            'seo' => 'array',
        ];
    }

    public static function instance(): self
    {
        return static::query()->firstOrCreate([]);
    }
}
