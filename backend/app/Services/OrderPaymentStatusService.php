<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;

class OrderPaymentStatusService
{
    public function __construct(private readonly WalletService $wallet) {}

    public function syncPaymentForOrderStatus(Order $order, string $orderStatus): void
    {
        $payment = $order->payment;

        if (! $payment) {
            return;
        }

        $normalized = Order::normalizeStatus($orderStatus);

        $paymentStatus = match ($normalized) {
            Order::STATUS_ACTIVE => Payment::STATUS_PAID,
            Order::STATUS_DRAFT => Payment::STATUS_PENDING,
            Order::STATUS_CANCELED => $this->paymentStatusForCancelledOrder($payment),
            Order::STATUS_COMPLETE => $payment->status,
            default => $payment->status,
        };

        $paymentUpdates = ['status' => $paymentStatus];

        if ($normalized === Order::STATUS_ACTIVE && ! $payment->paid_at) {
            $paymentUpdates['paid_at'] = now();
        }

        $payment->update($paymentUpdates);

        if ($paymentStatus === Payment::STATUS_PAID) {
            $this->wallet->settlePaidOrder($order->fresh(['payment', 'tour']));
        }
    }

    public function markRefunded(Payment $payment, ?string $stripeRefundId = null, ?int $refundAmount = null): void
    {
        $wasRefunded = $payment->status === Payment::STATUS_REFUNDED;

        $payment->update([
            'status' => Payment::STATUS_REFUNDED,
            'stripe_refund_id' => $stripeRefundId ?? $payment->stripe_refund_id,
            'refund_amount' => $refundAmount ?? $payment->amount,
            'refunded_at' => now(),
        ]);

        $order = $payment->order;

        if ($order) {
            $orderUpdates = [
                'status' => Order::STATUS_COMPLETE,
                'completed_at' => $order->completed_at ?? now(),
            ];

            if (! $order->cancelled_at) {
                $orderUpdates['cancelled_at'] = now();
            }

            $order->update($orderUpdates);
        }

        if (! $wasRefunded) {
            $this->wallet->debitAdminForRefund($payment->fresh(['order']), $refundAmount ?? (int) ($payment->refund_amount ?? $payment->amount));
        }
    }

    public function syncPaymentStatus(Order $order, string $paymentStatusLabel): void
    {
        $payment = $order->payment;

        if (! $payment) {
            return;
        }

        $dbStatus = match (strtolower(trim($paymentStatusLabel))) {
            'paid' => Payment::STATUS_PAID,
            'refunded' => Payment::STATUS_REFUNDED,
            'unpaid' => Payment::STATUS_PENDING,
            default => $payment->status,
        };

        $wasRefunded = $payment->status === Payment::STATUS_REFUNDED;

        $updates = ['status' => $dbStatus];

        if ($dbStatus === Payment::STATUS_PAID && ! $payment->paid_at) {
            $updates['paid_at'] = now();
        }

        if ($dbStatus === Payment::STATUS_REFUNDED) {
            $updates['refunded_at'] = $payment->refunded_at ?? now();
            $updates['refund_amount'] = $payment->refund_amount ?? $payment->amount;
        }

        $payment->update($updates);

        if ($dbStatus === Payment::STATUS_PAID) {
            $this->wallet->settlePaidOrder($order->fresh(['payment', 'tour']));
        }

        if ($dbStatus === Payment::STATUS_REFUNDED && ! $wasRefunded) {
            $this->wallet->debitAdminForRefund($payment->fresh(['order']));
        }
    }

    private function paymentStatusForCancelledOrder(Payment $payment): string
    {
        if ($payment->status === Payment::STATUS_REFUNDED) {
            return Payment::STATUS_REFUNDED;
        }

        if ($payment->status === Payment::STATUS_PAID) {
            return Payment::STATUS_PAID;
        }

        return Payment::STATUS_PENDING;
    }
}
