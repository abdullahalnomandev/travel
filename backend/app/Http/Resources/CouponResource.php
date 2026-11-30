<?php

namespace App\Http\Resources;

use App\Models\Coupon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Coupon */
class CouponResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'type' => $this->type === Coupon::TYPE_FIXED ? 'Fixed Amount' : 'Percentage',
            'value' => $this->type === Coupon::TYPE_FIXED
                ? round($this->value / 100, 2)
                : $this->value,
            'minPurchase' => round($this->min_purchase / 100, 2),
            'usageLimit' => $this->usage_limit,
            'used' => $this->used_count,
            'expiry' => $this->expires_at?->toDateString(),
            'starts_at' => $this->starts_at?->toIso8601String(),
            'status' => $this->computed_status,
            'scope' => $this->isAdminCoupon() ? 'admin' : 'vendor',
            'vendor_id' => $this->vendor_id,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
