<?php

namespace Database\Seeders;

use App\Models\Tour;
use App\Models\TourOption;
use Illuminate\Database\Seeder;

class TourSeeder extends Seeder{
    public function run(): void
    {
        $rijksmuseum = Tour::query()->updateOrCreate(
            ['slug' => 'rijksmuseum-entry-ticket'],
            [
                'title' => 'Amsterdam: Rijksmuseum Entry Ticket',
                'location' => 'Amsterdam, Netherlands',
                'description' => 'Skip the line and explore the masterpieces of Dutch art at the Rijksmuseum.',
                'image' => 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?q=80&w=1200&auto=format&fit=crop',
                'base_price' => 3096,
                'currency' => 'EUR',
                'is_active' => true,
                'is_featured' => true,
                'avg_rating' => 4.8,
                'reviews_count' => 128,
            ]
        );

        TourOption::query()->updateOrCreate(
            ['tour_id' => $rijksmuseum->id, 'name' => 'Rijksmuseum Entry Ticket'],
            [
                'description' => 'Standard entry ticket with access to all permanent collections.',
                'duration' => '2 hours',
                'price' => 3096,
                'currency' => 'EUR',
                'is_active' => true,
                'is_featured' => true,
            ]
        );

        $heineken = Tour::query()->updateOrCreate(
            ['slug' => 'heineken-experience'],
            [
                'title' => 'Amsterdam: Heineken Experience',
                'location' => 'Amsterdam, Netherlands',
                'description' => 'Discover the story behind the world-famous beer brand.',
                'image' => 'https://images.unsplash.com/photo-1510812431400-57401054251b?q=80&w=1200&auto=format&fit=crop',
                'base_price' => 2861,
                'currency' => 'EUR',
                'is_active' => true,
                'is_featured' => true,
                'avg_rating' => 4.8,
                'reviews_count' => 128,
            ]
        );

        TourOption::query()->updateOrCreate(
            ['tour_id' => $heineken->id, 'name' => 'Heineken Experience Ticket without Rooftop Access'],
            [
                'description' => null,
                'duration' => '1.5 hours',
                'price' => 2861,
                'currency' => 'EUR',
                'is_active' => true,
                'is_featured' => true,
            ]
        );

        TourOption::query()->updateOrCreate(
            ['tour_id' => $heineken->id, 'name' => 'Heineken Experience & Rooftop Entry Ticket'],
            [
                'description' => 'Visit the Heineken Experience and enjoy rooftop views over Amsterdam.',
                'duration' => '2 hours',
                'price' => 3434,
                'currency' => 'EUR',
                'is_active' => true,
                'is_featured' => true,
            ]
        );
    }
}
