<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/**
 * Vendor-facing order detail resource. Identical to AdminOrderDetailResource
 * except:
 *  - when the order's discount was subsidized by an admin coupon, the coupon
 *    is hidden entirely (no code, no discount line) and the pricing block is
 *    shown as if the order were never discounted — the vendor is paid the
 *    full, undiscounted amount, so their view should match;
 *  - platform_net (the admin's own profit/loss on the coupon) is never sent
 *    to a vendor under any circumstances.
 */
class VendorOrderDetailResource extends AdminOrderDetailResource
{
    public function toArray(Request $request): array
    {
        $data = parent::toArray($request);

        if ($this->resource->isAdminCouponDiscount()) {
            $subtotal = round($this->resource->subtotal_amount / 100, 2);
            $data['pricing']['coupon'] = null;
            $data['pricing']['coupon_discount'] = null;
            $data['pricing']['total'] = $subtotal; // == subtotal, renders like a plain no-coupon order
        }

        // parent::toArray() already computed platform_net (a private method
        // on the parent class still runs inside its own toArray() body even
        // for this subclass instance) — strip it unconditionally, it must
        // never reach the vendor.
        $data['pricing']['platform_net'] = null;

        return $data;
    }
}
