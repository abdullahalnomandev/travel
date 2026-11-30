<?php

namespace App\Services\Rapyd;

use App\Models\Payment;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class RapydRefundService
{
    public function __construct(
        private readonly RapydClient $client,
        private readonly RapydPaymentReference $paymentReference,
    ) {}

    /**
     * @return array{refund_id: string, amount_cents: int}
     */
    public function refund(Payment $payment, ?int $amountCents = null, ?string $reason = null): array
    {
        if (! $this->client->isConfigured()) {
            throw ValidationException::withMessages([
                'payment' => 'Rapyd is not configured.',
            ]);
        }

        $rapydPaymentId = $this->paymentReference->paymentIdFor($payment);
        $order = $payment->order;

        $merchantReference = $order
            ? $order->order_number.'-ref-'.Str::lower(Str::random(6))
            : $payment->transaction_number.'-ref-'.Str::lower(Str::random(6));

        $body = [
            'payment' => $rapydPaymentId,
            'merchant_reference_id' => $merchantReference,
            'reason' => $reason !== null && $reason !== ''
                ? $reason
                : 'Booking refund',
        ];

        if ($amountCents !== null && $amountCents > 0 && $amountCents < (int) $payment->amount) {
            $body['amount'] = round($amountCents / 100, 2);
        }

        try {
            $response = $this->client->createRefund($body);
        } catch (RuntimeException $e) {
            throw ValidationException::withMessages([
                'payment' => $e->getMessage(),
            ]);
        }

        $data = is_array($response['data'] ?? null) ? $response['data'] : [];
        $refundId = (string) ($data['id'] ?? '');

        if ($refundId === '') {
            throw ValidationException::withMessages([
                'payment' => 'Rapyd did not return a refund id.',
            ]);
        }

        $refundedCents = $amountCents ?? (int) $payment->amount;

        if (isset($data['amount']) && is_numeric($data['amount'])) {
            $refundedCents = (int) round(((float) $data['amount']) * 100);
        }

        $metadata = array_merge((array) ($payment->stripe_metadata ?? []), [
            'rapyd_payment_id' => $rapydPaymentId,
            'rapyd_refund_id' => $refundId,
            'rapyd_refund_merchant_reference_id' => $merchantReference,
        ]);

        $payment->update(['stripe_metadata' => $metadata]);

        return [
            'refund_id' => $refundId,
            'amount_cents' => $refundedCents,
        ];
    }
}
