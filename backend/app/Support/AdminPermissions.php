<?php

namespace App\Support;

class AdminPermissions
{
    public const ALL = [
        'dashboard',
        'analytics',
        'orders',
        'payments',
        'coupons',
        'tours',
        'reviews',
        'blog',
        'customers',
        'messages',
        'newsletter',
        'settings',
        'logs',
        'managers',
    ];

    public static function normalize(?array $permissions): array
    {
        if (empty($permissions)) {
            return [];
        }

        return array_values(array_unique(array_intersect($permissions, self::ALL)));
    }

    public static function validate(array $permissions): array
    {
        $normalized = self::normalize($permissions);

        if ($normalized === []) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'permissions' => ['Select at least one page permission.'],
            ]);
        }

        return $normalized;
    }
}
