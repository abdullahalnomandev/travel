<?php

namespace App\Services\Rapyd;

use App\Models\Payment;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class RapydPaymentReference
{
    public function __construct(
        private readonly RapydClient $client,
    ) {}

    public function paymentIdFor(Payment $payment): string
    {
        $metadata = (array) ($payment->stripe_metadata ?? []);
        $stored = isset($metadata['rapyd_payment_id']) ? (string) $metadata['rapyd_payment_id'] : '';

        if ($stored !== '' && str_starts_with($stored, 'payment_')) {
            return $stored;
        }

        $checkoutId = (string) ($payment->stripe_session_id ?? '');

        if ($checkoutId !== '') {
            try {
                $response = $this->client->retrieveCheckout($checkoutId);
                $nested = $response['data']['payment'] ?? null;

                if (is_array($nested) && ! empty($nested['id'])) {
                    return (string) $nested['id'];
                }
            } catch (\Throwable $e) {
                Log::warning('Rapyd could not resolve payment id from checkout', [
                    'payment_id' => $payment->id,
                    'checkout_id' => $checkoutId,
                    'message' => $e->getMessage(),
                ]);
            }
        }

        throw new RuntimeException('Rapyd payment id is missing for this booking. Complete payment or check Rapyd metadata.');
    }
}
