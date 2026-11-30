<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call([
            AdminAccountsSeeder::class,
            AdminRoleSeeder::class,
            SitePageSeeder::class,
            TourSeeder::class,
            BlogSeeder::class,
            DemoOrdersSeeder::class,
        ]);
    }
}
