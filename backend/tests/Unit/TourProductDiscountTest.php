<?php

namespace Tests\Unit;

use App\Http\Resources\TourResource;
use App\Models\Tour;
use App\Support\TourProductDiscount;
use Illuminate\Http\Request;
use Tests\TestCase;

class TourProductDiscountTest extends TestCase
{
    public function test_public_listing_includes_strike_through_original_price(): void
    {
        $tour = new Tour([
            'title' => 'Airport transfer',
            'slug' => 'airport-transfer-discount',
            'location' => 'Sharm El Sheikh',
            'duration' => '1hr 30 min',
            'base_price' => 2000,
            'from_price' => 2000,
            'currency' => 'USD',
            'is_active' => true,
            'discount_type' => TourProductDiscount::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ]);

        $payload = (new TourResource($tour))->toArray(Request::create('/api/tours/1'));

        $this->assertSame(18.0, $payload['price']);
        $this->assertSame(18.0, $payload['from_price']);
        $this->assertSame(20.0, $payload['original_price']);
        $this->assertSame('percentage', $payload['discount']['type']);
        $this->assertSame(10, $payload['discount']['value']);
    }

    public function test_product_discount_uses_coupon_math_on_booking_subtotal(): void
    {
        $tour = new Tour([
            'discount_type' => TourProductDiscount::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ]);

        $this->assertSame(200, TourProductDiscount::amountForSubtotal($tour, 2000));
        $this->assertSame(1800, TourProductDiscount::applyToTour($tour, 2000));
    }

    public function test_from_request_accepts_camel_case_keys(): void
    {
        $parsed = TourProductDiscount::fromRequest([
            'discountType' => 'flat',
            'discountValue' => 5,
        ]);

        $this->assertSame(TourProductDiscount::TYPE_FLAT, $parsed['discount_type']);
        $this->assertSame(500, $parsed['discount_value']);
    }

    public function test_bokun_discount_percentage_for_flat_and_percent(): void
    {
        $flat = new Tour([
            'discount_type' => TourProductDiscount::TYPE_FLAT,
            'discount_value' => 2000,
        ]);

        $this->assertSame(10.0, TourProductDiscount::bokunDiscountPercentage($flat, 20000));

        $percent = new Tour([
            'discount_type' => TourProductDiscount::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ]);

        $this->assertSame(10.0, TourProductDiscount::bokunDiscountPercentage($percent, 20000));
    }
}
