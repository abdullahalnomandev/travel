<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/**
 * Vendor-facing order list resource. Identical to AdminOrderResource except
 * the displayed amount is masked back to the undiscounted subtotal when the
 * order's discount was subsidized by an admin coupon — the vendor is paid as
 * if it never existed, so their view should look the same.
 */
class VendorOrderResource extends AdminOrderResource
{
    public function toArray(Request $request): array
    {
        $data = parent::toArray($request);

        if ($this->resource->isAdminCouponDiscount()) {
            $data['amount'] = round($this->resource->subtotal_amount / 100, 2);
            $data['coupon'] = null;
            $data['coupon_discount'] = null;
        } elseif ((int) $this->resource->coupon_discount > 0) {
            $data['coupon'] = $this->couponListPayload();
            $data['coupon_discount'] = $this->couponDiscountForList();
        } else {
            $data['coupon'] = null;
            $data['coupon_discount'] = null;
        }

        return $data;
    }
}
