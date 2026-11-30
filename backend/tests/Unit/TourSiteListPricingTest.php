<?php

namespace Tests\Unit;

use App\Models\Tour;
use App\Models\TourOption;
use App\Support\TourProductDiscount;
use Tests\TestCase;

class TourSiteListPricingTest extends TestCase
{
    public function test_group_rate_bills_once_for_two_guests(): void
    {
        $tour = new Tour([
            'adult_price' => 16397,
            'discount_type' => TourProductDiscount::TYPE_FLAT,
            'discount_value' => 1000,
        ]);

        $option = new TourOption(['price' => 16397]);

        $passengers = [[
            'id' => 1040060,
            'title' => 'Standard rate of 04 PAX',
            'ticketCategory' => 'GROUP',
            'quantity' => 2,
        ]];

        $this->assertSame(16397, $tour->subtotalCentsForPassengers($passengers, $option, []));
        $this->assertSame(
            15397,
            TourProductDiscount::applyToTour($tour, $tour->subtotalCentsForPassengers($passengers, $option, [])),
        );
    }

    public function test_product_discount_uses_catalog_list_when_live_bokun_is_lower(): void
    {
        $tour = new Tour([
            'adult_price' => 16397,
            'child_price' => 16397,
            'discount_type' => TourProductDiscount::TYPE_FLAT,
            'discount_value' => 1000,
        ]);

        $option = new TourOption(['price' => 16397]);

        $passengers = [[
            'id' => 1040060,
            'title' => 'Standard rate of 04 PAX',
            'ticketCategory' => 'GROUP',
            'quantity' => 1,
        ]];

        $liveById = ['1040060' => 16328];

        $this->assertSame(16397, $tour->siteListCentsForPassengerRow($passengers[0], $option, $liveById));
        $this->assertSame(16397, $tour->subtotalCentsForPassengers($passengers, $option, $liveById));
        $this->assertSame(
            15397,
            TourProductDiscount::applyToTour($tour, $tour->subtotalCentsForPassengers($passengers, $option, $liveById)),
        );
    }

    public function test_without_product_discount_live_price_wins(): void
    {
        $tour = new Tour([
            'adult_price' => 16397,
        ]);

        $option = new TourOption(['price' => 16397]);

        $passengers = [[
            'id' => 1040060,
            'title' => 'Guest',
            'ticketCategory' => 'ADULT',
            'quantity' => 1,
        ]];

        $liveById = ['1040060' => 16328];

        $this->assertSame(16328, $tour->siteListCentsForPassengerRow($passengers[0], $option, $liveById));
    }
}
