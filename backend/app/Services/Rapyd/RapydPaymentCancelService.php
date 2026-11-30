<?php

namespace App\Services\Rapyd;

use App\Models\Payment;
use Illuminate\Support\Facades\Log;

class RapydPaymentCancelService
{
    public function __construct(
        private readonly RapydClient $client,
        private readonly RapydPaymentReference $paymentReference,
    ) {}

    /**
     * Cancel an unpaid Rapyd payment (DELETE /v1/payments/:id), similar to expiring a Stripe Checkout session.
     */
    public function cancelUnpaidPayment(Payment $payment): void
    {
        if ($payment->payment_method !== 'rapyd') {
            return;
        }

        if ($payment->status !== Payment::STATUS_PENDING) {
            return;
        }

        if (! $this->client->isConfigured()) {
            return;
        }

        $metadata = (array) ($payment->stripe_metadata ?? []);
        $paymentId = isset($metadata['rapyd_payment_id']) ? (string) $metadata['rapyd_payment_id'] : '';

        if ($paymentId === '' && filled($payment->stripe_session_id)) {
            try {
                $paymentId = $this->paymentReference->paymentIdFor($payment);
            } catch (\Throwable) {
                $paymentId = '';
            }
        }

        if ($paymentId !== '') {
            try {
                $this->client->cancelPayment($paymentId);
            } catch (\Throwable $e) {
                Log::warning('Rapyd cancel payment failed', [
                    'payment_id' => $payment->id,
                    'rapyd_payment_id' => $paymentId,
                    'message' => $e->getMessage(),
                ]);
            }
        }

        $payment->update([
            'status' => Payment::STATUS_FAILED,
            'stripe_metadata' => array_merge($metadata, [
                'rapyd_payment_id' => $paymentId !== '' ? $paymentId : ($metadata['rapyd_payment_id'] ?? null),
                'rapyd_cancelled_at' => now()->toIso8601String(),
            ]),
        ]);
    }
}
