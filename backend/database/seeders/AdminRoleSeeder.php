<?php

namespace Database\Seeders;

use App\Models\AdminRole;
use App\Support\AdminPermissions;
use Illuminate\Database\Seeder;

class AdminRoleSeeder extends Seeder
{
    public function run(): void
    {
        AdminRole::query()->updateOrCreate(
            ['name' => 'Operations Manager'],
            [
                'description' => 'Access to dashboard, orders, tours, and customers.',
                'permissions' => ['dashboard', 'orders', 'tours', 'customers'],
                'status' => 'Active',
            ]
        );

        AdminRole::query()->updateOrCreate(
            ['name' => 'Support Manager'],
            [
                'description' => 'Access to messages, customers, and reviews.',
                'permissions' => ['dashboard', 'messages', 'newsletter', 'customers', 'reviews'],
                'status' => 'Active',
            ]
        );

        AdminRole::query()->updateOrCreate(
            ['name' => 'Full Access Manager'],
            [
                'description' => 'Access to all admin pages except managers.',
                'permissions' => array_values(array_filter(
                    AdminPermissions::ALL,
                    fn (string $permission) => $permission !== 'managers'
                )),
                'status' => 'Active',
            ]
        );
    }
}
