<?php

namespace App\Services;

use App\Jobs\ConfirmBokunBookingJob;
use App\Jobs\FulfillOrderJob;
use App\Models\Order;
use App\Models\Payment;

class OrderPaidCheckoutService
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly CouponService $coupons,
        private readonly WalletService $wallet,
        private readonly TourFavoriteService $tourFavorites,
    ) {}

    public function complete(Order $order, ?Payment $payment = null): void
    {
        $payment = $payment ?? $order->payment;
        $firstTimePaid = ! $order->isPaid();

        if ($firstTimePaid) {
            $order->update([
                'status' => Order::STATUS_PAID,
                'paid_at' => now(),
            ]);

            if ($order->coupon_id) {
                $order->loadMissing('coupon');

                if ($order->coupon) {
                    $this->coupons->incrementUsage($order->coupon);
                }
            }
        }

        // Stripe completion means the charge succeeded — always mark payment paid
        // even if the order row was already active (e.g. race / manual status).
        if ($payment && $payment->status !== Payment::STATUS_PAID) {
            $payment->update([
                'status' => Payment::STATUS_PAID,
                'paid_at' => $payment->paid_at ?? now(),
            ]);
        }

        $order = $order->fresh(['tour', 'payment']);

        // Credit admin wallet (net + coupon disclosure) before Bokun, PDF, or mail.
        $this->wallet->settlePaidOrder($order);

        if (
            ! config('services.bokun.skip_booking')
            && $order->bokun_confirmation_code
            && $order->bokun_status !== Order::BOKUN_CONFIRMED
        ) {
            try {
                ConfirmBokunBookingJob::dispatchSync($order->id);
            } catch (\Throwable) {
                ConfirmBokunBookingJob::dispatch($order->id);
            }
        }

        try {
            if (! $order->fresh()->fulfilled_at) {
                FulfillOrderJob::dispatchSync($order->id);
            }
        } catch (\Throwable) {
            FulfillOrderJob::dispatch($order->id);
        }

        $this->tourFavorites->removeTourAfterOrder($order->fresh());

        try {
            $this->notifications->orderPaid($order->fresh(['tour', 'payment']), $payment);
        } catch (\Throwable) {
            // Non-blocking for payment ledger.
        }
    }
}
