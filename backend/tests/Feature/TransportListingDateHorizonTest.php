<?php

namespace Tests\Feature;

use App\Models\BokunTourAvailableDate;
use App\Models\BokunTourLocation;
use App\Models\Category;
use App\Models\Tour;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransportListingDateHorizonTest extends TestCase
{
    use RefreshDatabase;

    public function test_pickup_beyond_public_booking_horizon_excludes_tours(): void
    {
        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers-horizon',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $tour = Tour::query()->create([
            'title' => 'Horizon test',
            'slug' => 'horizon-test',
            'location' => 'Italy',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 9001,
            'from_price' => 5000,
            'base_price' => 5000,
            'adult_price' => 5000,
            'child_price' => 5000,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 9001,
            'place_type' => 'pickup',
            'location' => 'Pickup P',
            'is_active' => true,
        ]);

        $far = now()->addDays(120)->toDateString();

        BokunTourAvailableDate::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 9001,
            'date' => $far,
        ]);

        $response = $this->getJson('/api/tours?'.http_build_query([
            'kind' => 'transport',
            'location' => 'Pickup P',
            'available_date' => $far,
        ]));

        $response->assertOk();
        $this->assertSame(0, $response->json('meta.total'));
    }
}
