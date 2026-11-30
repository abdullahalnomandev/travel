<?php

namespace App\Services\Rapyd;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class RapydCheckoutService
{
    public function __construct(
        private readonly RapydClient $client,
    ) {}

    public function clientConfigured(): bool
    {
        return $this->client->isConfigured();
    }

    /**
     * @return array{redirect_url: string, checkout_id: string}
     */
    public function createHostedCheckout(
        Order $order,
        string $countryIso2,
        string $successUrl,
        string $cancelUrl,
    ): array {
        if (! $this->client->isConfigured()) {
            throw new RuntimeException('Rapyd payment is not available.');
        }

        $amount = round($order->total_amount / 100, 2);

        $body = [
            'amount' => $amount,
            'country' => strtoupper($countryIso2),
            'currency' => 'USD',
            'complete_checkout_url' => $successUrl,
            'cancel_checkout_url' => $cancelUrl,
            'merchant_reference_id' => $order->order_number,
        ];

        Log::info('Rapyd checkout create request', [
            'order_number' => $order->order_number,
            'country' => $body['country'],
            'amount' => $amount,
            'complete_checkout_url' => $successUrl,
            'cancel_checkout_url' => $cancelUrl,
        ]);

        try {
            $response = $this->client->createCheckout($body);
        } catch (\Throwable $e) {
            Log::error('Rapyd checkout create failed', [
                'order_number' => $order->order_number,
                'message' => $e->getMessage(),
            ]);

            throw $e;
        }

        $data = $response['data'] ?? null;

        if (! is_array($data)) {
            throw new RuntimeException('Unexpected Rapyd checkout response.');
        }

        $checkoutId = (string) ($data['id'] ?? '');
        $redirectUrl = (string) ($data['redirect_url'] ?? '');

        if ($checkoutId === '' || $redirectUrl === '') {
            throw new RuntimeException('Rapyd did not return a checkout URL.');
        }

        return [
            'redirect_url' => $redirectUrl,
            'checkout_id' => $checkoutId,
        ];
    }

    public function recordPendingPayment(
        Order $order,
        string $checkoutId,
        string $redirectUrl,
        int $totalAmount,
        ?string $couponCode,
        int $couponDiscount,
        int $productDiscount,
    ): Payment {
        return Payment::query()->create([
            'order_id' => $order->id,
            'transaction_number' => Payment::generateTransactionNumber(),
            'stripe_session_id' => $checkoutId,
            'stripe_checkout_url' => $redirectUrl,
            'amount' => $totalAmount,
            'currency' => $order->currency,
            'payment_method' => 'rapyd',
            'status' => Payment::STATUS_PENDING,
            'stripe_metadata' => array_filter([
                'rapyd_checkout_id' => $checkoutId,
                'merchant_reference_id' => $order->order_number,
                'coupon_code' => $couponCode,
                'coupon_discount' => $couponDiscount > 0 ? $couponDiscount : null,
                'product_discount' => $productDiscount > 0 ? $productDiscount : null,
            ]),
        ]);
    }
}
