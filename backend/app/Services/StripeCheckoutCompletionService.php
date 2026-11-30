<?php

namespace App\Services;

use App\Mail\AdminOrderEventMail;
use App\Mail\OrderConfirmedMail;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\Mail;
use Stripe\Checkout\Session;
use Stripe\Stripe;

class StripeCheckoutCompletionService
{
    public function __construct(
        private readonly StripePaymentSyncService $stripePaymentSync,
        private readonly OrderPaidCheckoutService $orderPaidCheckout,
        private readonly EmailNotificationService $emailNotification,
        private readonly WalletService $wallet,
    ) {}

    public function completeFromSessionId(string $sessionId, ?string $orderNumber = null): Order
    {
        Stripe::setApiKey(config('services.stripe.secret'));

        $session = Session::retrieve($sessionId, [
            'expand' => ['payment_intent'],
        ]);

        return $this->completeFromSession($session, $orderNumber, sendNotifications: true);
    }

    public function completeFromSession(object $session, ?string $orderNumber = null, bool $sendNotifications = false): Order
    {
        if (! $this->sessionIsPaid($session)) {
            throw new \RuntimeException('Stripe checkout is not paid yet.');
        }

        $order = $this->resolveOrder($session, $orderNumber);

        if (! $order) {
            throw new \RuntimeException('Order not found for this checkout session.');
        }

        $wasPaid = $order->isPaid();

        $payment = Payment::query()
            ->where('stripe_session_id', $session->id)
            ->first() ?? $order->payment;

        // Mark order paid and credit wallet before Stripe field sync so coupon usage
        // and order status are settled in one pass (sync may also set payment paid).
        $this->orderPaidCheckout->complete($order, $payment);

        if ($payment) {
            $this->stripePaymentSync->syncFromCheckoutSession($payment->fresh(), $session);
        }

        $order = $order->fresh(['payment', 'tour', 'user']);
        $this->wallet->settlePaidOrder($order);

        if ($sendNotifications && ! $wasPaid && $order->isPaid()) {
            $this->sendPaidNotifications($order);
        }

        return $order;
    }

    private function sessionIsPaid(object $session): bool
    {
        $paymentStatus = (string) ($session->payment_status ?? '');

        if ($paymentStatus === 'paid') {
            return true;
        }

        return (string) ($session->status ?? '') === 'complete' && $paymentStatus !== 'unpaid';
    }

    private function resolveOrder(object $session, ?string $orderNumber): ?Order
    {
        $orderId = $session->metadata->order_id ?? null;

        if ($orderId) {
            $order = Order::query()->find($orderId);
        } elseif ($orderNumber) {
            $order = Order::query()->where('order_number', $orderNumber)->first();
        } else {
            $order = Payment::query()
                ->where('stripe_session_id', $session->id)
                ->first()
                ?->order;
        }

        if (! $order) {
            return null;
        }

        if ($orderNumber && $order->order_number !== $orderNumber) {
            throw new \RuntimeException('Order does not match this checkout session.');
        }

        return $order;
    }

    private function sendPaidNotifications(Order $order): void
    {
        if ($this->emailNotification->shouldSendOrderConfirmedEmail($order->user)) {
            Mail::to($order->customer_email)->send(new OrderConfirmedMail($order));
        }

        if ($this->emailNotification->shouldSendAdminNewOrderEmail()) {
            $this->emailNotification->sendToAdmin(
                'new_order',
                fn ($admin) => new AdminOrderEventMail($admin, $order, 'created'),
            );
        }
    }
}
