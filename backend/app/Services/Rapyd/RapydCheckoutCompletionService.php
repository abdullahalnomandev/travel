<?php

namespace App\Services\Rapyd;

use App\Mail\AdminOrderEventMail;
use App\Mail\OrderConfirmedMail;
use App\Models\Order;
use App\Models\Payment;
use App\Services\EmailNotificationService;
use App\Services\OrderPaidCheckoutService;
use App\Services\WalletService;
use Illuminate\Support\Facades\Mail;

class RapydCheckoutCompletionService
{
    public function __construct(
        private readonly RapydClient $client,
        private readonly OrderPaidCheckoutService $orderPaidCheckout,
        private readonly EmailNotificationService $emailNotification,
        private readonly WalletService $wallet,
    ) {}

    /**
     * @param  array<string, mixed>  $paymentData  Rapyd payment object from webhook or checkout
     */
    public function completeFromRapydPayment(array $paymentData, bool $sendNotifications = true): ?Order
    {
        if (! $this->paymentIsSuccessful($paymentData)) {
            return null;
        }

        $merchantReference = (string) ($paymentData['merchant_reference_id'] ?? '');
        $order = Order::query()->where('order_number', $merchantReference)->first();

        if (! $order) {
            return null;
        }

        if ($order->isPaid()) {
            return $order;
        }

        $payment = $order->payment;

        if (! $payment || $payment->payment_method !== 'rapyd') {
            $payment = Payment::query()
                ->where('order_id', $order->id)
                ->where('payment_method', 'rapyd')
                ->latest('id')
                ->first();
        }

        if (! $payment) {
            return null;
        }

        $wasPaid = $order->isPaid();

        $metadata = array_merge((array) ($payment->stripe_metadata ?? []), [
            'rapyd_payment_id' => $paymentData['id'] ?? null,
            'rapyd_status' => $paymentData['status'] ?? null,
            'rapyd_paid_at' => $paymentData['paid_at'] ?? null,
        ]);

        $payment->update([
            'status' => Payment::STATUS_PAID,
            'paid_at' => now(),
            'stripe_payment_status' => (string) ($paymentData['status'] ?? 'paid'),
            'payment_method_type' => (string) ($paymentData['payment_method_type'] ?? 'rapyd'),
            'stripe_metadata' => $metadata,
        ]);

        $this->orderPaidCheckout->complete($order->fresh(), $payment->fresh());

        $order = $order->fresh(['payment', 'tour', 'user']);
        $this->wallet->settlePaidOrder($order);

        if ($sendNotifications && ! $wasPaid && $order->isPaid()) {
            $this->sendPaidNotifications($order);
        }

        return $order;
    }

    public function completeFromOrderNumber(string $orderNumber): Order
    {
        $order = Order::query()->where('order_number', $orderNumber)->first();

        if (! $order) {
            throw new \RuntimeException('Order not found.');
        }

        if ($order->isPaid()) {
            return $order;
        }

        $payment = Payment::query()
            ->where('order_id', $order->id)
            ->where('payment_method', 'rapyd')
            ->where('status', Payment::STATUS_PENDING)
            ->latest('id')
            ->first();

        $checkoutId = (string) ($payment?->stripe_session_id ?? '');

        if ($checkoutId === '') {
            throw new \RuntimeException('No pending Rapyd checkout for this order.');
        }

        return $this->completeFromCheckoutId($checkoutId, $orderNumber);
    }

    public function completeFromCheckoutId(string $checkoutId, ?string $orderNumber = null): Order
    {
        $payment = Payment::query()
            ->where('stripe_session_id', $checkoutId)
            ->where('payment_method', 'rapyd')
            ->first();

        if (! $payment) {
            throw new \RuntimeException('Payment not found for this Rapyd checkout.');
        }

        $order = $payment->order;

        if (! $order) {
            throw new \RuntimeException('Order not found for this Rapyd checkout.');
        }

        if ($orderNumber && $order->order_number !== $orderNumber) {
            throw new \RuntimeException('Order does not match this Rapyd checkout.');
        }

        if ($order->isPaid()) {
            return $order;
        }

        try {
            $response = $this->client->retrieveCheckout($checkoutId);
            $data = is_array($response['data'] ?? null) ? $response['data'] : [];
            $paymentData = $data['payment'] ?? null;

            if (is_array($paymentData)) {
                $completed = $this->completeFromRapydPayment($paymentData, sendNotifications: true);

                if ($completed) {
                    return $completed;
                }

                $paymentId = (string) ($paymentData['id'] ?? '');

                if ($paymentId !== '') {
                    $payResponse = $this->client->retrievePayment($paymentId);
                    $payData = is_array($payResponse['data'] ?? null) ? $payResponse['data'] : null;

                    if (is_array($payData)) {
                        $completed = $this->completeFromRapydPayment($payData, sendNotifications: true);

                        if ($completed) {
                            return $completed;
                        }
                    }
                }
            }

            if ($this->checkoutIndicatesPaid($data)) {
                $merchantReference = (string) ($data['merchant_reference_id'] ?? $order->order_number);
                $synthetic = [
                    'merchant_reference_id' => $merchantReference,
                    'paid' => true,
                    'status' => 'CLO',
                    'id' => is_array($paymentData) ? ($paymentData['id'] ?? null) : null,
                ];

                $completed = $this->completeFromRapydPayment($synthetic, sendNotifications: true);

                if ($completed) {
                    return $completed;
                }
            }
        } catch (\Throwable) {
            // Webhook may still complete the order.
        }

        throw new \RuntimeException('Rapyd payment is not confirmed yet. Please wait a moment.');
    }

    /**
     * @param  array<string, mixed>  $checkoutData
     */
    private function checkoutIndicatesPaid(array $checkoutData): bool
    {
        $status = strtoupper((string) ($checkoutData['status'] ?? ''));

        return in_array($status, ['DON', 'CLO', 'COMPLETED', 'COMPLETE'], true);
    }

    /**
     * @param  array<string, mixed>  $paymentData
     */
    private function paymentIsSuccessful(array $paymentData): bool
    {
        $paid = $paymentData['paid'] ?? false;
        $status = strtoupper((string) ($paymentData['status'] ?? ''));

        if ($paid === true) {
            return true;
        }

        return in_array($status, ['CLO', 'CLD'], true);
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
