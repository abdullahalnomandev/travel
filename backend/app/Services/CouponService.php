<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\Tour;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CouponService
{
    public function findByCode(string $code): ?Coupon
    {
        $normalized = Str::upper(trim($code));

        if ($normalized === '') {
            return null;
        }

        return Coupon::query()->where('code', $normalized)->first();
    }

    /**
     * @return array{coupon: Coupon, discount_amount: int, total_amount: int, subtotal_amount: int}
     */
    public function validateForTour(Coupon $coupon, Tour $tour, int $subtotalCents): array
    {
        $this->assertTourScope($coupon, $tour);
        $this->assertRedeemable($coupon, $subtotalCents);

        $discountAmount = $this->calculateDiscount($coupon, $subtotalCents);

        return [
            'coupon' => $coupon,
            'subtotal_amount' => $subtotalCents,
            'discount_amount' => $discountAmount,
            'total_amount' => max(0, $subtotalCents - $discountAmount),
        ];
    }

    public function calculateDiscount(Coupon $coupon, int $subtotalCents): int
    {
        if ($subtotalCents <= 0) {
            return 0;
        }

        $discount = match ($coupon->type) {
            Coupon::TYPE_PERCENTAGE => (int) round($subtotalCents * min(100, max(1, $coupon->value)) / 100),
            Coupon::TYPE_FIXED => min($coupon->value, $subtotalCents),
            default => 0,
        };

        return min($discount, $subtotalCents);
    }

    public function assertTourScope(Coupon $coupon, Tour $tour): void
    {
        if ($coupon->isVendorCoupon() && (int) $tour->vendor_id !== (int) $coupon->vendor_id) {
            $this->failCoupon('This coupon is not valid for this tour.');
        }
    }

    public function assertRedeemable(Coupon $coupon, int $subtotalCents): void
    {
        $message = $this->redeemabilityMessage($coupon, $subtotalCents);

        if ($message !== null) {
            $this->failCoupon($message);
        }
    }

    public function redeemabilityMessage(Coupon $coupon, int $subtotalCents): ?string
    {
        if ($coupon->is_disabled) {
            return 'This coupon is no longer available.';
        }

        if ($coupon->hasReachedUsageLimit()) {
            return 'This coupon has reached its usage limit.';
        }

        if ($coupon->expires_at && $coupon->expires_at->isPast()) {
            return 'This coupon has expired.';
        }

        if ($coupon->starts_at && $coupon->starts_at->isFuture()) {
            return 'This coupon is not active yet.';
        }

        if ($subtotalCents < $coupon->min_purchase) {
            $minimum = number_format($coupon->min_purchase / 100, 2);

            return "Minimum purchase of \${$minimum} is required for this coupon.";
        }

        return null;
    }

    private function failCoupon(string $message): void
    {
        throw ValidationException::withMessages([
            'code' => [$message],
            'coupon_code' => [$message],
        ]);
    }

    /**
     * @param  array<int, array<string, mixed>>  $lineItems
     * @return array<int, array<string, mixed>>
     */
    public function applyDiscountToLineItems(array $lineItems, int $subtotalCents, int $discountCents): array
    {
        if ($discountCents <= 0 || $subtotalCents <= 0) {
            return $lineItems;
        }

        $factor = ($subtotalCents - $discountCents) / $subtotalCents;

        return array_map(function (array $item) use ($factor) {
            $item['price_data']['unit_amount'] = max(
                0,
                (int) round($item['price_data']['unit_amount'] * $factor)
            );

            return $item;
        }, $lineItems);
    }

    public function incrementUsage(Coupon $coupon): void
    {
        $coupon->increment('used_count');
    }

    /**
     * Immutable coupon details stored on the order at checkout time.
     *
     * @return array{
     *     id: int,
     *     code: string,
     *     type: string,
     *     value: int,
     *     scope: 'admin'|'vendor',
     *     vendor_id: int|null,
     *     min_purchase: int
     * }
     */
    public function orderSnapshot(Coupon $coupon): array
    {
        return [
            'id' => (int) $coupon->id,
            'code' => $coupon->code,
            'type' => $coupon->type,
            'value' => (int) $coupon->value,
            'scope' => $coupon->isAdminCoupon() ? 'admin' : 'vendor',
            'vendor_id' => $coupon->vendor_id !== null ? (int) $coupon->vendor_id : null,
            'min_purchase' => (int) $coupon->min_purchase,
        ];
    }

    public function mapFrontendStatusToAttributes(string $status): array
    {
        return match ($status) {
            'Disabled' => [
                'is_disabled' => true,
                'starts_at' => null,
            ],
            'Scheduled' => [
                'is_disabled' => false,
                'starts_at' => now()->addDay()->startOfDay(),
            ],
            default => [
                'is_disabled' => false,
                'starts_at' => null,
            ],
        };
    }

    public function mapFrontendTypeToDb(string $type): string
    {
        return $type === 'Fixed Amount' ? Coupon::TYPE_FIXED : Coupon::TYPE_PERCENTAGE;
    }

    public function mapDbTypeToFrontend(string $type): string
    {
        return $type === Coupon::TYPE_FIXED ? 'Fixed Amount' : 'Percentage';
    }
}
