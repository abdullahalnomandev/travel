<?php

namespace Tests\Feature;

use App\Models\BokunTourAvailableDate;
use App\Models\BokunTourLocation;
use App\Models\BokunTransferAvailabilitySlot;
use App\Models\Category;
use App\Models\Tour;
use App\Services\Bokun\BokunAvailabilityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransferRouteSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_dropoff_only_labels_are_not_returned_as_from_options(): void
    {
        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $tour = Tour::query()->create([
            'title' => 'Naples Matera',
            'slug' => 'naples-matera',
            'location' => 'Italy',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 783,
            'from_price' => 10000,
            'base_price' => 10000,
            'adult_price' => 10000,
            'child_price' => 10000,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 783,
            'place_type' => 'pickup',
            'bokun_pickup_place_id' => 1,
            'location' => 'Naples International Airport – Airport',
            'is_active' => true,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 783,
            'place_type' => 'dropoff',
            'bokun_pickup_place_id' => 2,
            'location' => 'Matera – 75100 MT Matera',
            'is_active' => true,
        ]);

        $from = $this->getJson('/api/transfers/locations/from');
        $from->assertOk();
        $from->assertJsonMissing(['Matera – 75100 MT Matera']);

        $to = $this->getJson('/api/transfers/locations/to?from='.urlencode('Naples International Airport – Airport'));
        $to->assertOk();
        $to->assertJsonFragment(['Matera – 75100 MT Matera']);
    }

    public function test_to_locations_require_matching_route(): void
    {
        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $tour = Tour::query()->create([
            'title' => 'Airport to City',
            'slug' => 'airport-city',
            'location' => 'Rome',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 1001,
            'from_price' => 10000,
            'base_price' => 10000,
            'adult_price' => 10000,
            'child_price' => 10000,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 1001,
            'place_type' => 'pickup',
            'bokun_pickup_place_id' => 1,
            'location' => 'Airport A',
            'is_active' => true,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 1001,
            'place_type' => 'dropoff',
            'bokun_pickup_place_id' => 2,
            'location' => 'Hotel B',
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/transfers/locations/to?from='.urlencode('Airport A'));
        $response->assertOk();
        $response->assertJsonFragment(['Hotel B']);
    }

    public function test_quote_uses_synced_slot_pricing(): void
    {
        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $tour = Tour::query()->create([
            'title' => 'Route',
            'slug' => 'route',
            'location' => 'Rome',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 2002,
            'from_price' => 5000,
            'base_price' => 5000,
            'adult_price' => 5000,
            'child_price' => 5000,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 2002,
            'place_type' => 'pickup',
            'bokun_pickup_place_id' => 10,
            'location' => 'From X',
            'is_active' => true,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 2002,
            'place_type' => 'dropoff',
            'bokun_pickup_place_id' => 11,
            'location' => 'To Y',
            'is_active' => true,
        ]);

        $date = now()->addDays(5)->toDateString();

        BokunTransferAvailabilitySlot::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 2002,
            'travel_date' => $date,
            'bokun_rate_id' => 99,
            'start_time_id' => null,
            'currency' => 'USD',
            'price_cents' => 12345,
            'unlimited' => true,
            'sold_out' => false,
            'is_active' => true,
            'synced_at' => now(),
        ]);

        $this->mock(BokunAvailabilityService::class, function ($mock) use ($date) {
            $mock->shouldReceive('fetchLiveNormalized')->andReturn([
                'dates' => [$date],
                'slots' => [
                    [
                        'date' => $date,
                        'unlimited' => true,
                        'sold_out' => false,
                        'prices' => [
                            99 => [
                                'adult_cents' => 12345,
                                'currency' => 'USD',
                            ],
                        ],
                    ],
                ],
            ]);
        });

        $response = $this->getJson('/api/transfers/quote?'.http_build_query([
            'from' => 'From X',
            'to' => 'To Y',
            'departure_date' => $date,
            'trip_type' => 'one_way',
            'passengers' => 2,
        ]));

        $response->assertOk();
        $response->assertJsonPath('data.total_cents', 12345);
    }

    public function test_available_dates_use_bokun_date_index_not_orphan_slots(): void
    {
        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers-route-dates',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $tour = Tour::query()->create([
            'title' => 'Route dates',
            'slug' => 'route-dates',
            'location' => 'Italy',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 3003,
            'from_price' => 5000,
            'base_price' => 5000,
            'adult_price' => 5000,
            'child_price' => 5000,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 3003,
            'place_type' => 'pickup',
            'location' => 'Pickup P',
            'is_active' => true,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 3003,
            'place_type' => 'dropoff',
            'location' => 'Dropoff D',
            'is_active' => true,
        ]);

        $bookable = now()->addDays(7)->toDateString();
        $orphan = now()->addDays(30)->toDateString();

        BokunTourAvailableDate::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 3003,
            'date' => $bookable,
        ]);

        BokunTransferAvailabilitySlot::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 3003,
            'travel_date' => $orphan,
            'bokun_rate_id' => 1,
            'currency' => 'USD',
            'price_cents' => 1000,
            'unlimited' => true,
            'sold_out' => false,
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/transfers/available-dates?'.http_build_query([
            'from' => 'Pickup P',
            'to' => 'Dropoff D',
            'direction' => 'outbound',
        ]));

        $response->assertOk();
        $response->assertJsonPath('data.dates', [$bookable]);
    }
}
