<?php

namespace App\Http\Controllers;

use App\Models\Coupon;
use App\Support\CheckoutCurrency;
use App\Models\Tour;
use App\Models\TourOption;
use App\Services\CouponService;
use App\Services\TourLivePricing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CouponValidationController extends Controller
{
    public function __construct(
        private readonly CouponService $coupons,
        private readonly TourLivePricing $livePricing,
    ) {}

    public function validate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'tour_id' => ['required', 'integer', 'exists:tours,id'],
            'tour_option_id' => ['required', 'integer', 'exists:tour_options,id'],
            'tour_date' => ['nullable', 'date'],
            'bokun_start_time_id' => ['nullable', 'integer'],
            'adults' => ['nullable', 'integer', 'min:0', 'max:50'],
            'children' => ['nullable', 'integer', 'min:0', 'max:50'],
            'passengers' => ['nullable', 'array', 'max:20'],
            'passengers.*.id' => ['required'],
            'passengers.*.quantity' => ['required', 'integer', 'min:0', 'max:50'],
        ]);

        $tour = Tour::query()->published()->findOrFail($validated['tour_id']);
        $option = TourOption::query()
            ->where('tour_id', $tour->id)
            ->where('is_active', true)
            ->findOrFail($validated['tour_option_id']);

        $passengers = $tour->resolvePassengerSelections($validated);
        $guestCount = $tour->passengerCounts($passengers)['guest_count'];

        if ($guestCount < 1) {
            throw ValidationException::withMessages([
                'passengers' => ['At least one guest is required.'],
            ]);
        }

        $minGuests = $option->minGuests();
        if ($guestCount < $minGuests) {
            throw ValidationException::withMessages([
                'passengers' => [$minGuests === 1
                    ? 'At least one guest is required.'
                    : "This option requires at least {$minGuests} guests."],
            ]);
        }

        $maxGuests = $tour->maxBookingQuantity($option);
        if ($guestCount > $maxGuests) {
            throw ValidationException::withMessages([
                'passengers' => ["This option allows a maximum of {$maxGuests} per booking."],
            ]);
        }

        $subtotalCents = $tour->subtotalCentsForPassengers(
            $passengers,
            $option,
            $this->livePricing->liveCategoryPrices($tour, $option, $validated)
        );

        $coupon = $this->coupons->findByCode($validated['code']);

        if (! $coupon) {
            throw ValidationException::withMessages([
                'code' => ['Invalid coupon code.'],
            ]);
        }

        $result = $this->coupons->validateForTour($coupon, $tour, $subtotalCents);

        return response()->json([
            'data' => [
                'code' => $coupon->code,
                'type' => $coupon->type === Coupon::TYPE_FIXED ? 'Fixed Amount' : 'Percentage',
                'value' => $coupon->type === Coupon::TYPE_FIXED
                    ? $coupon->value
                    : (int) $coupon->value,
                'discount_percent' => $coupon->type === Coupon::TYPE_PERCENTAGE ? (int) $coupon->value : null,
                'discount_fixed' => $coupon->type === Coupon::TYPE_FIXED ? (int) $coupon->value : null,
                'subtotal_amount' => $result['subtotal_amount'],
                'discount_amount' => $result['discount_amount'],
                'total_amount' => $result['total_amount'],
                'currency' => CheckoutCurrency::code(),
            ],
        ]);
    }
}
