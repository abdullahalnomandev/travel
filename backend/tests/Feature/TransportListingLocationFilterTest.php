<?php

namespace Tests\Feature;

use App\Models\BokunTourLocation;
use App\Models\Category;
use App\Models\Tour;
use App\Support\TourSearchSupport;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

class TransportListingLocationFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_location_query_matches_synced_pickup_place_not_only_tour_city(): void
    {
        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $tour = Tour::query()->create([
            'title' => 'Rome transfer',
            'slug' => 'rome-transfer',
            'location' => 'Rome, Italy',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 763,
            'from_price' => 32239,
            'base_price' => 32239,
            'adult_price' => 32239,
            'child_price' => 32239,
        ]);

        $pickupLabel = "Fiumicino Airport — Via dell' Aeroporto di Fiumicino, 320, 54 Fiumicino";

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 763,
            'bokun_pickup_place_id' => 99,
            'location' => $pickupLabel,
        ]);

        $request = Request::create('/api/tours', 'GET', [
            'kind' => 'transport',
            'location' => $pickupLabel,
        ]);

        $query = TourSearchSupport::baseQuery();
        TourSearchSupport::applyFilters($query, $request);

        $this->assertSame(1, $query->count());
        $this->assertSame($tour->id, $query->value('id'));
    }
}
