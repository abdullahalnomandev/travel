<?php

namespace App\Services;

use App\Models\Payment;
use Illuminate\Support\Carbon;
use Stripe\Charge;
use Stripe\PaymentIntent;
use Stripe\Stripe;

class StripePaymentSyncService
{
    public function syncFromCheckoutSession(Payment $payment, object $session): Payment
    {
        Stripe::setApiKey(config('services.stripe.secret'));

        $attributes = [
            'stripe_session_id' => $session->id,
            'stripe_payment_intent_id' => $session->payment_intent ?? $payment->stripe_payment_intent_id,
            'stripe_customer_id' => $session->customer ?? null,
            'stripe_checkout_url' => $session->url ?? $payment->stripe_checkout_url,
            'stripe_metadata' => $this->sessionSnapshot($session),
        ];

        if (! empty($session->payment_intent)) {
            $attributes = array_merge(
                $attributes,
                $this->paymentIntentDetails((string) $session->payment_intent)
            );
        }

        if (! empty($session->amount_total)) {
            $attributes['amount'] = (int) $session->amount_total;
        }

        if (($session->payment_status ?? null) === 'paid') {
            $attributes['status'] = Payment::STATUS_PAID;
            $attributes['paid_at'] = $payment->paid_at ?? Carbon::now();
        }

        $payment->update($attributes);

        return $payment->fresh();
    }

    public function syncFromPaymentIntent(Payment $payment, object $paymentIntent): Payment
    {
        Stripe::setApiKey(config('services.stripe.secret'));

        $attributes = array_merge(
            [
                'stripe_payment_intent_id' => $paymentIntent->id,
                'stripe_payment_status' => $paymentIntent->status ?? null,
                'failure_message' => $paymentIntent->last_payment_error->message ?? null,
            ],
            $this->paymentIntentDetails($paymentIntent->id)
        );

        $payment->update($attributes);

        return $payment->fresh();
    }

    private function paymentIntentDetails(string $paymentIntentId): array
    {
        $paymentIntent = PaymentIntent::retrieve($paymentIntentId, [
            'expand' => ['latest_charge'],
        ]);

        $attributes = [
            'stripe_payment_status' => $paymentIntent->status,
            'failure_message' => $paymentIntent->last_payment_error->message ?? null,
        ];

        $charge = $paymentIntent->latest_charge;

        if (is_string($charge) && $charge !== '') {
            $charge = Charge::retrieve($charge);
        }

        if (is_object($charge)) {
            $attributes['stripe_charge_id'] = $charge->id;
            $attributes['receipt_url'] = $charge->receipt_url ?? null;

            $details = $charge->payment_method_details ?? null;

            if ($details) {
                $attributes['payment_method_type'] = $details->type ?? null;

                if (($details->type ?? null) === 'card' && isset($details->card)) {
                    $attributes['card_brand'] = $details->card->brand ?? null;
                    $attributes['card_last4'] = $details->card->last4 ?? null;
                }
            }
        }

        return $attributes;
    }

    private function sessionSnapshot(object $session): array
    {
        return [
            'session_id' => $session->id ?? null,
            'payment_status' => $session->payment_status ?? null,
            'status' => $session->status ?? null,
            'mode' => $session->mode ?? null,
            'customer_email' => $session->customer_details->email ?? $session->customer_email ?? null,
            'customer_name' => $session->customer_details->name ?? null,
            'customer_phone' => $session->customer_details->phone ?? null,
            'amount_subtotal' => $session->amount_subtotal ?? null,
            'amount_total' => $session->amount_total ?? null,
            'currency' => $session->currency ?? null,
            'metadata' => (array) ($session->metadata ?? []),
        ];
    }
}
