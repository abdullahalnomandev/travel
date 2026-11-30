<?php

namespace Tests\Feature;

use App\Models\BokunTourAvailableDate;
use App\Models\BokunTourLocation;
use App\Models\BokunTransferAvailabilitySlot;
use App\Models\Category;
use App\Models\Tour;
use App\Models\TourOption;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TransferAvailabilityEndpointTest extends TestCase
{
    use RefreshDatabase;

    public function test_transfer_availability_uses_synced_db_without_calling_bokun(): void
    {
        Http::fake();
        Http::preventStrayRequests();

        $category = Category::query()->create([
            'name' => 'Transfers',
            'slug' => 'transfers-availability',
            'bokun_key' => 'TRANSFERS_AND_GROUND_TRANSPORT',
        ]);

        $tour = Tour::query()->create([
            'title' => 'Airport transfer',
            'slug' => 'airport-transfer',
            'location' => 'Rome',
            'category' => 'Transfers',
            'category_id' => $category->id,
            'currency' => 'USD',
            'is_active' => true,
            'from_bokun' => true,
            'bokun_id' => 835,
            'bokun_booking_type' => 'DATE_AND_TIME',
            'from_price' => 5000,
            'base_price' => 5000,
            'adult_price' => 5000,
            'child_price' => 5000,
        ]);

        TourOption::query()->create([
            'tour_id' => $tour->id,
            'name' => 'Standard',
            'price' => 5000,
            'currency' => 'USD',
            'is_active' => true,
            'bokun_rate_id' => 99,
        ]);

        $date = now()->addDays(4)->toDateString();

        BokunTourAvailableDate::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 835,
            'date' => $date,
        ]);

        BokunTransferAvailabilitySlot::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 835,
            'travel_date' => $date,
            'bokun_rate_id' => 99,
            'start_time_id' => 1001,
            'start_time' => '09:00',
            'currency' => 'USD',
            'price_cents' => 12300,
            'child_price_cents' => 12300,
            'unlimited' => true,
            'sold_out' => false,
            'is_active' => true,
            'synced_at' => now(),
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 835,
            'place_type' => 'pickup',
            'bokun_pickup_place_id' => 41,
            'location' => 'Fiumicino Airport',
            'title' => 'Fiumicino Airport',
            'is_active' => true,
        ]);

        BokunTourLocation::query()->create([
            'tour_id' => $tour->id,
            'bokun_id' => 835,
            'place_type' => 'dropoff',
            'bokun_pickup_place_id' => 42,
            'location' => 'Rome Termini',
            'title' => 'Rome Termini',
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/tours/'.$tour->id.'/availability?'.http_build_query([
            'start' => now()->toDateString(),
            'end' => now()->addDays(90)->toDateString(),
        ]));

        $response->assertOk();
        $response->assertJsonPath('data.source', 'db');
        $response->assertJsonPath('data.dates', [$date]);
        $response->assertJsonPath('data.slots.0.start_time', '09:00');
        $response->assertJsonPath('data.slots.0.prices.99.adult_cents', 12300);
        $response->assertJsonPath('data.transfers.pickup.places.0.id', 41);
        $response->assertJsonPath('data.transfers.dropoff.places.0.id', 42);
        $response->assertJsonPath('data.transfers.pickup.by_rate.99.pickup', 'PRESELECTED');
        $response->assertJsonPath('data.transfers.pickup.by_rate.99.dropoff', 'PRESELECTED');

        Http::assertNothingSent();
    }
}
