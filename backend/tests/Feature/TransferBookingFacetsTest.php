<?php

namespace Tests\Feature;

use App\Models\BokunTourAvailableDate;
use App\Models\BokunTourLocation;
use App\Models\Category;
use App\Models\Tour;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransferBookingFacetsTest extends TestCase
{
    use RefreshDatabase;

    public function test_booking_facets_cross_filters_location_and_date(): void
    {
        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $naples = Tour::query()->create([
            'title' => 'Naples transfer',
            'slug' => 'naples-transfer',
            'location' => 'Naples, Italy',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 1001,
            'from_price' => 5000,
            'base_price' => 5000,
            'adult_price' => 5000,
            'child_price' => 5000,
        ]);

        $rome = Tour::query()->create([
            'title' => 'Rome transfer',
            'slug' => 'rome-transfer',
            'location' => 'Rome, Italy',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 1002,
            'from_price' => 6000,
            'base_price' => 6000,
            'adult_price' => 6000,
            'child_price' => 6000,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $naples->id,
            'bokun_id' => 1001,
            'location' => 'Naples, Italy',
        ]);
        BokunTourLocation::query()->create([
            'tour_id' => $rome->id,
            'bokun_id' => 1002,
            'location' => 'Rome, Italy',
        ]);

        BokunTourAvailableDate::query()->create([
            'tour_id' => $naples->id,
            'bokun_id' => 1001,
            'date' => now()->addDays(5)->toDateString(),
        ]);
        BokunTourAvailableDate::query()->create([
            'tour_id' => $rome->id,
            'bokun_id' => 1002,
            'date' => now()->addDays(10)->toDateString(),
        ]);

        $all = $this->getJson('/api/transfers/booking-facets');
        $all->assertOk();
        $all->assertJsonPath('data.locations', ['Naples, Italy', 'Rome, Italy']);

        $byLocation = $this->getJson('/api/transfers/booking-facets?location=Naples,%20Italy');
        $byLocation->assertOk();
        $dates = $byLocation->json('data.dates');
        $this->assertCount(1, $dates);
        $this->assertSame(now()->addDays(5)->toDateString(), $dates[0]);

        $date = now()->addDays(10)->toDateString();
        $byDate = $this->getJson('/api/transfers/booking-facets?date='.$date);
        $byDate->assertOk();
        $byDate->assertJsonPath('data.locations', ['Rome, Italy']);
    }
}
