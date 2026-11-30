<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\Rapyd\RapydRefundService;
use Illuminate\Validation\ValidationException;
use Stripe\Exception\ApiErrorException;
use Stripe\Refund;
use Stripe\Stripe;

class StripeRefundService
{
    public function __construct(
        private readonly OrderPaymentStatusService $orderPaymentStatus,
        private readonly NotificationService $notifications,
        private readonly WalletService $vendorWallet,
        private readonly RapydRefundService $rapydRefund,
    ) {}

    /**
     * @param  int|null  $amountCents  Optional partial-refund amount, in
     *                                 cents. Omitting it (the default for
     *                                 every existing caller) refunds the
     *                                 full payment, exactly as before.
     * @param  string  $walletMode  How this refund affects wallets:
     *                              'split' (default) — the usual reversal,
     *                              vendor's payable reversed from the vendor
     *                              wallet, commission reversed from the admin
     *                              wallet. 'vendor' — the vendor's wallet
     *                              absorbs both their own payable AND the
     *                              commission (see
     *                              WalletService::debitVendorFullyForCancellation()).
     *                              'none' — no wallet effect at all, for a
     *                              refund whose wallet side was already fully
     *                              settled by an earlier, separate step (e.g.
     *                              confirming the customer refund that
     *                              follows an already-approved late
     *                              cancellation).
     */
    public function refund(Payment $payment, ?User $actor = null, ?int $amountCents = null, string $walletMode = 'none'): Payment
    {
        if ($payment->status !== Payment::STATUS_PAID) {
            throw ValidationException::withMessages([
                'payment' => 'Only paid payments can be refunded.',
            ]);
        }

        if ($payment->stripe_charge_id || $payment->stripe_payment_intent_id) {
            $this->refundViaStripe($payment, $amountCents);
        } elseif ($payment->payment_method === 'rapyd') {
            $this->refundViaRapyd($payment, $amountCents);
        } else {
            $this->orderPaymentStatus->markRefunded($payment, null, $amountCents);
        }

        $fresh = $payment->fresh(['order']);

        if ($walletMode === 'vendor') {
            $this->vendorWallet->debitVendorFullyForCancellation($fresh);
        } elseif ($walletMode === 'split') {
            $this->vendorWallet->debitFromRefund($fresh);
        }

        // Runs regardless of $walletMode (including 'none', e.g. the
        // late-cancellation follow-up refund) — it's the final leg of the
        // pass-through ledger, sending the customer's refund back out of
        // whatever the admin wallet is holding for this order. No-ops on its
        // own for payments made under the legacy ledger model.
        $this->vendorWallet->debitAdminForRefund($fresh, $amountCents ?? (int) ($fresh->refund_amount ?? $fresh->amount));

        $this->notifications->paymentRefunded($fresh, $actor);

        return $fresh;
    }

    private function refundViaRapyd(Payment $payment, ?int $amountCents = null): void
    {
        $result = $this->rapydRefund->refund($payment, $amountCents);

        $this->orderPaymentStatus->markRefunded(
            $payment,
            $result['refund_id'],
            $result['amount_cents'],
        );
    }

    private function refundViaStripe(Payment $payment, ?int $amountCents = null): void
    {
        Stripe::setApiKey(config('services.stripe.secret'));

        try {
            $params = [];

            if ($payment->stripe_charge_id) {
                $params['charge'] = $payment->stripe_charge_id;
            } elseif ($payment->stripe_payment_intent_id) {
                $params['payment_intent'] = $payment->stripe_payment_intent_id;
            }

            if ($amountCents !== null) {
                $params['amount'] = $amountCents;
            }

            $refund = Refund::create($params);

            $this->orderPaymentStatus->markRefunded(
                $payment,
                $refund->id,
                $amountCents ?? (int) ($refund->amount ?? $payment->amount)
            );
        } catch (ApiErrorException $exception) {
            throw ValidationException::withMessages([
                'payment' => $exception->getMessage(),
            ]);
        }
    }
}
