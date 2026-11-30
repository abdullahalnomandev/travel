<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Tour;
use Illuminate\Http\Request;

trait AuthorizesVendorResource
{
    protected function vendorId(Request $request): int
    {
        return (int) $request->user()->id;
    }

    protected function isVendorOrder(Order $order, int $vendorId): bool
    {
        $order->loadMissing('tour');

        return $order->tour !== null && (int) $order->tour->vendor_id === $vendorId;
    }

    protected function isVendorTour(Tour $tour, int $vendorId): bool
    {
        return (int) $tour->vendor_id === $vendorId;
    }

    protected function isVendorPayment(Payment $payment, int $vendorId): bool
    {
        $payment->loadMissing('order.tour');

        return $payment->order !== null
            && $payment->order->tour !== null
            && (int) $payment->order->tour->vendor_id === $vendorId;
    }
}
