<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use App\Models\VendorSettlementInvoice;
use App\Models\Withdrawal;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WalletService
{
    public function platformCommissionPercent(): float
    {
        return (float) config('services.vendor_wallet.platform_commission_percent', 10);
    }

    public function commissionPercentFor(User $vendor): float
    {
        $vendor->loadMissing('vendorProfile');
        $rate = $vendor->vendorProfile?->commission_percent;

        if ($rate !== null) {
            return (float) $rate;
        }

        return $this->platformCommissionPercent();
    }

    public function minWithdrawalAmount(): int
    {
        return (int) config('services.vendor_wallet.min_withdrawal_amount', 5000);
    }

    public function withdrawalFeePercent(): float
    {
        return (float) config('services.vendor_wallet.withdrawal_fee_percent', 0);
    }

    public function getOrCreateWallet(User $user, string $type = 'vendor'): Wallet
    {
        return Wallet::query()->firstOrCreate(
            ['user_id' => $user->id, 'type' => $type],
            ['currency' => 'USD'],
        );
    }

    /**
     * Recompute balance_after on each ledger row (running total in the wallet).
     */
    public function syncLedgerRunningBalances(Wallet $wallet): void
    {
        $running = 0;

        WalletTransaction::query()
            ->where('wallet_id', $wallet->id)
            ->orderBy('id')
            ->eachById(function (WalletTransaction $tx) use (&$running) {
                if ($this->ledgerTransactionAffectsTotal($tx)) {
                    $running += $tx->type === WalletTransaction::TYPE_CREDIT
                        ? (int) $tx->amount
                        : -(int) $tx->amount;
                }

                $running = max(0, $running);

                if ((int) $tx->balance_after !== $running) {
                    $tx->forceFill(['balance_after' => $running])->saveQuietly();
                }
            });
    }

    private function ledgerTransactionAffectsTotal(WalletTransaction $tx): bool
    {
        if (! in_array($tx->category, [
            WalletTransaction::CATEGORY_COUPON_DISCOUNT,
            WalletTransaction::CATEGORY_VENDOR_COUPON,
        ], true)) {
            return true;
        }

        return ! (bool) ($tx->metadata['informational_only'] ?? false);
    }

    /**
     * The single platform owner account (role=admin, is_owner=true) that the
     * platform-level admin wallet is attached to.
     */
    public function platformOwner(): ?User
    {
        return User::query()->where('role', 'admin')->where('is_owner', true)->first();
    }

    public function overview(User $user, string $type = 'vendor'): array
    {
        $wallet = $this->getOrCreateWallet($user, $type);

        if ($type === 'admin') {
            $this->syncLedgerRunningBalances($wallet);
        }

        $pendingWithdrawals = $wallet->withdrawals()
            ->whereIn('status', [Withdrawal::STATUS_PENDING, Withdrawal::STATUS_PROCESSING])
            ->sum('amount');

        $data = [
            'balance' => round($wallet->balance / 100, 2),
            'pending_amount' => round($wallet->pending_amount / 100, 2),
            'hold_amount' => round($wallet->hold_amount / 100, 2),
            'total_amount' => round(($wallet->balance + $wallet->pending_amount + $wallet->hold_amount) / 100, 2),
            'pending_withdrawals' => round($pendingWithdrawals / 100, 2),
            'total_earned' => round($wallet->total_earned / 100, 2),
            'total_withdraw' => round($wallet->total_withdraw / 100, 2),
            'total_fees' => round($wallet->total_fees / 100, 2),
            'currency' => $wallet->currency,
            'min_withdrawal_amount' => round($this->minWithdrawalAmount() / 100, 2),
            'withdrawal_fee_percent' => $this->withdrawalFeePercent(),
            'has_payout_method' => $wallet->hasPayoutMethod(),
            'payout_method' => [
                'method' => $wallet->payout_method ?? 'bank_transfer',
                'bank_name' => $wallet->bank_name,
                'account_holder' => $wallet->account_holder,
                'account_number_masked' => $wallet->maskedAccountNumber(),
                'routing_number' => $wallet->routing_number,
                'swift_code' => $wallet->swift_code,
            ],
        ];

        // The admin owner has no vendorProfile, so commissionPercentFor()
        // would be misleading for the admin wallet — only surface it for
        // vendor wallets.
        if ($type === 'vendor') {
            $data['platform_commission_percent'] = $this->commissionPercentFor($user);
        }

        return $data;
    }

    /**
     * Splits a pre-discount subtotal into commission and vendor payable.
     * Commission is always a percentage of the full subtotal, regardless of
     * any coupon — only the vendor's own coupon discount (if any) is then
     * subtracted from what they're paid. An admin coupon's discount never
     * reaches this method: the platform absorbs it separately (see
     * Order::adminAbsorbedDiscountCents() / AdminOrderDetailResource).
     */
    public function splitGross(int $subtotalCents, float $percent, int $vendorAbsorbedDiscountCents = 0): array
    {
        $percent = max(0, min(100, $percent));
        $commission = (int) round($subtotalCents * ($percent / 100));
        $vendorAbsorbedDiscountCents = max(0, min($vendorAbsorbedDiscountCents, $subtotalCents));

        return [
            'commission_percent' => round($percent, 2),
            'commission_amount' => $commission,
            'vendor_payable' => max(0, $subtotalCents - $commission - $vendorAbsorbedDiscountCents),
        ];
    }

    public function settlePaidOrder(Order $order): void
    {
        $order->loadMissing(['tour', 'payment']);
        $payment = $order->payment;

        if ($order->isPaid() && $payment && $payment->status !== Payment::STATUS_PAID) {
            $payment->update([
                'status' => Payment::STATUS_PAID,
                'paid_at' => $payment->paid_at ?? $order->paid_at ?? now(),
            ]);
            $payment = $payment->fresh();
        }

        if ($payment && ($payment->status === Payment::STATUS_PAID || $order->isPaid())) {
            if ($payment->status !== Payment::STATUS_PAID && $order->isPaid()) {
                $payment->update([
                    'status' => Payment::STATUS_PAID,
                    'paid_at' => $payment->paid_at ?? now(),
                ]);
                $payment = $payment->fresh();
            }

            if ($payment->status === Payment::STATUS_PAID) {
                if (! $order->isPaid()) {
                    if (Order::normalizeStatus((string) $order->status) === Order::STATUS_CANCELED) {
                        return;
                    }

                    $order->update([
                        'status' => Order::STATUS_ACTIVE,
                        'paid_at' => $order->paid_at ?? now(),
                    ]);
                }

                $this->creditFromPayment($payment->fresh(['order.tour']));

                return;
            }
        }

        $this->storeOrderCommission($order, $payment);
    }

    /** Align order status and payment status when checkout left them out of sync. */
    public function reconcileOrderPayment(Order $order): void
    {
        if (Order::normalizeStatus((string) $order->status) === Order::STATUS_CANCELED) {
            return;
        }

        $order->loadMissing(['payment', 'tour']);
        $payment = $order->payment;

        if (! $payment) {
            return;
        }

        $paymentPaid = $payment->status === Payment::STATUS_PAID;
        $orderPaid = $order->isPaid();

        if ($orderPaid === $paymentPaid) {
            return;
        }

        $this->settlePaidOrder($order->fresh(['payment', 'tour']));
    }

    /**
     * Backfill wallet ledger rows for paid orders that never received
     * payment_received (e.g. checkout completed before settlement ran).
     */
    public function settleMissingLedgersForPaidOrders(): int
    {
        $settled = 0;

        Payment::query()
            ->where('status', Payment::STATUS_PAID)
            ->whereHas('order')
            ->orderBy('id')
            ->chunkById(50, function ($payments) use (&$settled) {
                foreach ($payments as $payment) {
                    $hasLedger = WalletTransaction::query()
                        ->where('reference_type', Payment::class)
                        ->where('reference_id', $payment->id)
                        ->where('category', WalletTransaction::CATEGORY_PAYMENT_RECEIVED)
                        ->exists();

                    if ($hasLedger) {
                        $order = $payment->order;

                        if ($order && ! $order->isPaid()) {
                            $this->settlePaidOrder($order->fresh(['payment', 'tour']));
                        }

                        continue;
                    }

                    $order = $payment->order;

                    if ($order) {
                        $this->settlePaidOrder($order->fresh(['payment', 'tour']));
                        $settled++;
                    }
                }
            });

        return $settled;
    }

    public function storeOrderCommission(Order $order, ?Payment $payment = null): Order
    {
        if ($this->hasCommissionSnapshot($order)) {
            return $order;
        }

        $order->update($this->commissionSnapshot($order, $payment));

        return $order->fresh();
    }

    public function creditFromPayment(Payment $payment): void
    {
        $payment->loadMissing('order.tour');

        $order = $payment->order;

        if (! $order || $payment->status !== Payment::STATUS_PAID) {
            return;
        }

        DB::transaction(function () use ($payment, $order) {
            $lockedOrder = Order::query()->lockForUpdate()->find($order->id);

            if (! $lockedOrder) {
                return;
            }

            if (! $this->hasCommissionSnapshot($lockedOrder)) {
                $lockedOrder->update($this->commissionSnapshot($lockedOrder, $payment));
                $lockedOrder->refresh();
            }

            $exists = WalletTransaction::query()
                ->where('reference_type', Payment::class)
                ->where('reference_id', $payment->id)
                ->where('category', WalletTransaction::CATEGORY_PAYMENT_RECEIVED)
                ->exists();

            if ($exists) {
                $this->recordAdminCouponDiscountLedger($payment, $lockedOrder);

                return;
            }

            $actualPaid = $this->resolveCustomerPaidCents($payment, $lockedOrder);

            $this->settleAdminForPayment($payment, $lockedOrder, $actualPaid);
        });
    }

    /**
     * Net amount the customer paid (post-coupon), used for admin wallet credits.
     */
    private function resolveCustomerPaidCents(Payment $payment, Order $order): int
    {
        $fromPayment = max(0, (int) $payment->amount);
        $fromOrder = max(0, (int) $order->total_amount);
        $discount = max(0, (int) $order->coupon_discount + (int) $order->product_discount);
        $subtotal = max(0, (int) $order->subtotal_amount);

        if ($fromOrder > 0) {
            if ($fromPayment === $fromOrder) {
                return $fromOrder;
            }

            if ($discount > 0 && $fromPayment === $subtotal && $fromOrder === max(0, $subtotal - $discount)) {
                return $fromOrder;
            }

            if ($fromPayment > $fromOrder) {
                return $fromOrder;
            }
        }

        return $fromPayment > 0 ? $fromPayment : $fromOrder;
    }

    /**
     * Books the admin wallet's side of a booking payment as a real
     * double-entry pass-through instead of a single net commission credit:
     * the amount actually charged to the customer lands in the admin wallet
     * first (CATEGORY_PAYMENT_RECEIVED), then the vendor's own share is paid
     * back out of it (CATEGORY_VENDOR_PAYOUT) — netting to the commission,
     * the same ending balance the old single-credit model produced. This
     * makes the vendor's later payout reversible as its own credit
     * (see debitFromRefund()/hasNewLedgerModel()) instead of the platform's
     * commission having to stand in for it.
     *
     * $actualPaid must be what Stripe actually charged (Payment::$amount),
     * NOT $commission + $net — those two can exceed the actual charge for an
     * admin-coupon order, where the discount is computed against the full
     * undiscounted subtotal and absorbed by the platform rather than the
     * vendor (see Order::adminAbsorbedDiscountCents()). Crediting the admin
     * wallet the undiscounted figure here would credit it more than it ever
     * received, since debitAdminForRefund() only ever debits back the real
     * refunded amount. Using the actual charge instead means an admin
     * coupon correctly shrinks the platform's own leftover commission,
     * without touching the vendor's payout. No-ops if no platform owner is
     * configured.
     */
    private function settleAdminForPayment(Payment $payment, Order $order, int $actualPaid): void
    {
        $owner = $this->platformOwner();

        if (! $owner) {
            return;
        }

        $exists = WalletTransaction::query()
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->where('category', WalletTransaction::CATEGORY_PAYMENT_RECEIVED)
            ->exists();

        if ($exists) {
            $this->recordAdminCouponDiscountLedger($payment, $order);

            return;
        }

        $adminWallet = $this->getOrCreateWallet($owner, 'admin');
        $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);

        $subtotal = (int) $order->subtotal_amount;
        $netReceived = max(0, $actualPaid);
        $adminCoupon = $order->adminAbsorbedDiscountCents();
        // Ledger shows pre-discount subtotal, then a separate coupon row (admin-funded).
        $creditAmount = $adminCoupon > 0 && $subtotal > 0 ? $subtotal : $netReceived;
        $pricingMeta = $this->orderLedgerMetadata($order, $payment);

        // Held in pending until the tour date passes (wallet:release-pending-earnings).
        $adminWallet->increment('pending_amount', $creditAmount);
        $adminWallet->increment('total_earned', $creditAmount);
        $adminWallet->refresh();

        WalletTransaction::query()->create([
            'wallet_id' => $adminWallet->id,
            'type' => WalletTransaction::TYPE_CREDIT,
            'category' => WalletTransaction::CATEGORY_PAYMENT_RECEIVED,
            'status' => WalletTransaction::STATUS_PENDING,
            'amount' => $creditAmount,
            'balance_after' => $adminWallet->ledgerTotalCents(),
            'currency' => $adminWallet->currency,
            'description' => $this->adminPaymentReceivedDescription($order),
            'reference_type' => Payment::class,
            'reference_id' => $payment->id,
            'metadata' => array_merge($pricingMeta, [
                'gross_subtotal' => $subtotal,
                'customer_paid' => $netReceived,
                'pending_hold_cents' => $adminCoupon > 0 ? $netReceived : $creditAmount,
            ]),
        ]);

        $this->recordAdminCouponDiscountLedger($payment, $order, $adminWallet);
    }

    /**
     * Coupon subsidy row for the admin wallet (does not change balance).
     */
    private function recordAdminCouponDiscountLedger(Payment $payment, Order $order, ?Wallet $adminWallet = null): void
    {
        $adminAbsorbed = $order->adminAbsorbedDiscountCents();
        $couponOnly = (int) $order->coupon_discount;
        $couponDiscount = $adminAbsorbed > 0 ? $adminAbsorbed : $couponOnly;

        if ($couponDiscount <= 0) {
            return;
        }

        $exists = WalletTransaction::query()
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->where('category', WalletTransaction::CATEGORY_COUPON_DISCOUNT)
            ->exists();

        if ($exists) {
            return;
        }

        $owner = $this->platformOwner();

        if (! $owner) {
            return;
        }

        if (! $adminWallet) {
            $adminWallet = $this->getOrCreateWallet($owner, 'admin');
            $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);
        }

        $subtotal = (int) $order->subtotal_amount;
        $informationalOnly = $adminAbsorbed <= 0;
        $pricingMeta = $this->orderLedgerMetadata($order, $payment);

        if (! $informationalOnly) {
            $adminWallet->decrement('pending_amount', $couponDiscount);
            $adminWallet->decrement('total_earned', $couponDiscount);
            $adminWallet->refresh();
        }

        WalletTransaction::query()->create([
            'wallet_id' => $adminWallet->id,
            'type' => WalletTransaction::TYPE_DEBIT,
            'category' => WalletTransaction::CATEGORY_COUPON_DISCOUNT,
            'status' => WalletTransaction::STATUS_COMPLETED,
            'amount' => $couponDiscount,
            'balance_after' => $adminWallet->ledgerTotalCents(),
            'currency' => $adminWallet->currency,
            'description' => $this->adminCouponDiscountDescription($order),
            'reference_type' => Payment::class,
            'reference_id' => $payment->id,
            'metadata' => array_merge($pricingMeta, [
                'informational_only' => $informationalOnly,
                'subtotal_before_discount' => $subtotal,
            ]),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function orderLedgerMetadata(Order $order, ?Payment $payment = null): array
    {
        $meta = [
            'order_number' => $order->order_number,
            'subtotal_amount' => (int) $order->subtotal_amount,
            'coupon_discount' => (int) $order->coupon_discount,
            'product_discount' => (int) $order->product_discount,
            'total_amount' => (int) $order->total_amount,
        ];

        if ($payment !== null) {
            $meta['customer_paid'] = (int) $payment->amount;
        }

        return $meta;
    }

    private function formatMoney(int $cents, string $currency = 'USD'): string
    {
        return number_format($cents / 100, 2).' '.$currency;
    }

    private function vendorBookingDescription(Order $order, int $commissionCents): string
    {
        $percent = (float) ($order->commission_percent ?? 0);

        return "Booking earning for order {$order->order_number} — platform commission {$this->formatMoney($commissionCents)} ({$percent}%)";
    }

    private function vendorCouponDiscountDescription(Order $order): string
    {
        return "Vendor coupon for order {$order->order_number}";
    }

    private function adminPaymentReceivedDescription(Order $order): string
    {
        return "Order received for {$order->order_number}";
    }

    private function adminCouponDiscountDescription(Order $order): string
    {
        $code = $this->orderCouponCode($order);
        $discount = $this->formatMoney($order->adminAbsorbedDiscountCents(), $order->currency ?? 'USD');
        $subtotal = $this->formatMoney((int) $order->subtotal_amount, $order->currency ?? 'USD');

        if ($code) {
            return "Discount / coupon ({$code}) {$discount} — subtotal {$subtotal} for order {$order->order_number}";
        }

        return "Discount {$discount} — subtotal {$subtotal} for order {$order->order_number}";
    }

    private function orderCouponCode(Order $order): ?string
    {
        $snapshot = $order->coupon_snapshot;

        if (is_array($snapshot) && ! empty($snapshot['code'])) {
            return (string) $snapshot['code'];
        }

        return null;
    }

    private function vendorCouponAdminDisclosureDescription(Order $order): string
    {
        return "Vendor coupon / discount for order {$order->order_number} (funded by vendor)";
    }

    private function adminVendorPayoutDescription(Order $order, int $commission, float $percent): string
    {
        return "Vendor payout for order {$order->order_number} — platform commission {$this->formatMoney($commission)} ({$percent}%)";
    }

    /**
     * Whether a payment was processed under the new pass-through ledger
     * model (settleAdminForPayment() above) rather than the old single
     * commission credit. Cancellation/refund logic branches on this so
     * payments made before this model shipped keep reversing exactly as
     * they always did — only new payments get the fuller double-entry
     * reversal.
     */
    private function hasNewLedgerModel(Payment $payment): bool
    {
        return WalletTransaction::query()
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->where('category', WalletTransaction::CATEGORY_PAYMENT_RECEIVED)
            ->exists();
    }

    /**
     * Moves still-pending booking/commission/admin payment credits tied to an
     * order's payment into the withdrawable balance after the tour has run.
     */
    public function releasePendingEarnings(Order $order): void
    {
        $order->loadMissing('payment');
        $payment = $order->payment;

        if (! $payment) {
            return;
        }

        DB::transaction(function () use ($payment) {
            foreach ([
                WalletTransaction::CATEGORY_BOOKING,
                WalletTransaction::CATEGORY_COMMISSION,
                WalletTransaction::CATEGORY_PAYMENT_RECEIVED,
            ] as $category) {
                $transaction = WalletTransaction::query()
                    ->where('reference_type', Payment::class)
                    ->where('reference_id', $payment->id)
                    ->where('category', $category)
                    ->lockForUpdate()
                    ->first();

                if (! $transaction || $transaction->status !== WalletTransaction::STATUS_PENDING) {
                    continue;
                }

                $wallet = Wallet::query()->lockForUpdate()->find($transaction->wallet_id);

                if (! $wallet) {
                    continue;
                }

                $amount = $this->pendingReleaseAmountForTransaction($payment, $transaction, $wallet);

                if ($amount <= 0) {
                    continue;
                }

                $wallet->decrement('pending_amount', $amount);
                $wallet->increment('balance', $amount);
                $wallet->refresh();

                $transaction->update([
                    'status' => WalletTransaction::STATUS_COMPLETED,
                    'balance_after' => $wallet->ledgerTotalCents(),
                ]);
            }
        });
    }

    private function pendingReleaseAmountForTransaction(
        Payment $payment,
        WalletTransaction $transaction,
        Wallet $wallet,
    ): int {
        $amount = (int) $transaction->amount;

        if ($transaction->category === WalletTransaction::CATEGORY_PAYMENT_RECEIVED) {
            $meta = is_array($transaction->metadata) ? $transaction->metadata : [];
            if (isset($meta['pending_hold_cents'])) {
                $amount = max(0, (int) $meta['pending_hold_cents']);
            } else {
                $couponTxn = WalletTransaction::query()
                    ->where('wallet_id', $wallet->id)
                    ->where('reference_type', Payment::class)
                    ->where('reference_id', $payment->id)
                    ->where('category', WalletTransaction::CATEGORY_COUPON_DISCOUNT)
                    ->first();

                if ($couponTxn && ! ($couponTxn->metadata['informational_only'] ?? true)) {
                    $amount = max(0, $amount - (int) $couponTxn->amount);
                }
            }
        }

        return min($amount, max(0, (int) $wallet->pending_amount));
    }

    private function commissionSnapshot(Order $order, ?Payment $payment = null): array
    {
        return [
            'commission_percent' => null,
            'commission_amount' => 0,
            'vendor_payable' => 0,
        ];
    }

    private function hasCommissionSnapshot(Order $order): bool
    {
        return $order->getRawOriginal('commission_amount') !== null
            && $order->getRawOriginal('vendor_payable') !== null;
    }

    public function debitFromRefund(Payment $payment): void
    {
        $payment->loadMissing('order.tour');

        $order = $payment->order;
        $tour = $order?->tour;

        if (! $order || ! $tour?->vendor_id) {
            return;
        }

        $vendor = User::query()->find($tour->vendor_id);

        if (! $vendor) {
            return;
        }

        DB::transaction(function () use ($payment, $order, $vendor) {
            $vendorWallet = $this->getOrCreateWallet($vendor);

            $this->reverseWalletCredit(
                $payment,
                $order,
                $vendorWallet,
                WalletTransaction::CATEGORY_BOOKING,
                WalletTransaction::CATEGORY_REFUND,
                "Refund reversal for order {$order->order_number}",
            );

            $owner = $this->platformOwner();

            if (! $owner) {
                return;
            }

            $adminWallet = $this->getOrCreateWallet($owner, 'admin');

            if ($this->hasNewLedgerModel($payment)) {
                $this->reverseAdminVendorPayout($payment, $order, $adminWallet);

                return;
            }

            // Legacy payment (predates the pass-through ledger model): fall
            // back to reversing the admin wallet's original net commission
            // credit exactly as before.
            $this->reverseWalletCredit(
                $payment,
                $order,
                $adminWallet,
                WalletTransaction::CATEGORY_COMMISSION,
                WalletTransaction::CATEGORY_COMMISSION_REFUND,
                "Commission reversal for order {$order->order_number}",
            );
        });
    }

    /**
     * The new-ledger-model counterpart of reverseWalletCredit() for the
     * admin wallet: instead of debiting admin's own commission credit, it
     * CREDITS back the exact amount admin had earlier paid out to the vendor
     * (CATEGORY_VENDOR_PAYOUT) — the vendor's own booking credit is reversed
     * separately, by the caller, via the usual reverseWalletCredit() above.
     * Net effect across both wallets is identical to the legacy path: admin
     * ends this payment back at zero.
     */
    private function reverseAdminVendorPayout(Payment $payment, Order $order, Wallet $adminWallet): void
    {
        $alreadyReversed = WalletTransaction::query()
            ->where('wallet_id', $adminWallet->id)
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->where('category', WalletTransaction::CATEGORY_VENDOR_PAYOUT_REVERSAL)
            ->exists();

        if ($alreadyReversed) {
            return;
        }

        $originalPayout = WalletTransaction::query()
            ->where('wallet_id', $adminWallet->id)
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->where('category', WalletTransaction::CATEGORY_VENDOR_PAYOUT)
            ->lockForUpdate()
            ->first();

        if (! $originalPayout) {
            return;
        }

        $amount = (int) $originalPayout->amount;

        $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);
        $adminWallet->increment('balance', $amount);
        $adminWallet->refresh();

        WalletTransaction::query()->create([
            'wallet_id' => $adminWallet->id,
            'type' => WalletTransaction::TYPE_CREDIT,
            'category' => WalletTransaction::CATEGORY_VENDOR_PAYOUT_REVERSAL,
            'status' => WalletTransaction::STATUS_COMPLETED,
            'amount' => $amount,
            'balance_after' => $adminWallet->ledgerTotalCents(),
            'currency' => $adminWallet->currency,
            'description' => "Vendor payout reversed for order {$order->order_number}",
            'reference_type' => Payment::class,
            'reference_id' => $payment->id,
            'metadata' => [
                'order_number' => $order->order_number,
                'reversed_payout' => $amount,
            ],
        ]);
    }

    /**
     * Debits the admin wallet for the amount actually refunded to the
     * customer — the final leg of the pass-through ledger model, run
     * whenever a Stripe (or manual) refund actually executes, regardless of
     * which wallet-reversal mode applied. No-ops for payments made under the
     * legacy ledger model (see hasNewLedgerModel()): under that model the
     * admin wallet never held more than its own commission, so debiting the
     * full refund amount from it would be wrong — the legacy reversal above
     * already settles admin's side on its own.
     */
    public function debitAdminForRefund(Payment $payment, ?int $refundAmountCents = null): void
    {
        $payment->loadMissing('order');

        $order = $payment->order;

        if (! $order || ! $this->hasNewLedgerModel($payment)) {
            return;
        }

        $amount = $refundAmountCents ?? (int) ($payment->refund_amount ?? $payment->amount);

        if ($amount <= 0) {
            return;
        }

        DB::transaction(function () use ($payment, $order, $amount) {
            $owner = $this->platformOwner();

            if (! $owner) {
                return;
            }

            $exists = WalletTransaction::query()
                ->where('reference_type', Payment::class)
                ->where('reference_id', $payment->id)
                ->where('category', WalletTransaction::CATEGORY_REFUND_PAYOUT)
                ->exists();

            if ($exists) {
                return;
            }

            $adminWallet = $this->getOrCreateWallet($owner, 'admin');
            $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);

            $paymentCredit = WalletTransaction::query()
                ->where('wallet_id', $adminWallet->id)
                ->where('reference_type', Payment::class)
                ->where('reference_id', $payment->id)
                ->where('category', WalletTransaction::CATEGORY_PAYMENT_RECEIVED)
                ->lockForUpdate()
                ->first();

            $wasPending = $paymentCredit
                && $paymentCredit->status === WalletTransaction::STATUS_PENDING;

            // Not clamped — a partial/duplicate Stripe refund sequence could
            // in principle exceed what's currently held for this order, and
            // the debt should surface rather than silently be capped.
            if ($wasPending) {
                $adminWallet->decrement('pending_amount', $amount);
                $paymentCredit->update(['status' => WalletTransaction::STATUS_REVERSED]);
            } else {
                $adminWallet->decrement('balance', $amount);
            }

            $adminWallet->decrement('total_earned', $amount);
            $adminWallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $adminWallet->id,
                'type' => WalletTransaction::TYPE_DEBIT,
                'category' => WalletTransaction::CATEGORY_REFUND_PAYOUT,
                'status' => WalletTransaction::STATUS_COMPLETED,
                'amount' => $amount,
                'balance_after' => $adminWallet->ledgerTotalCents(),
                'currency' => $adminWallet->currency,
                'description' => "Customer refund issued for order {$order->order_number}",
                'reference_type' => Payment::class,
                'reference_id' => $payment->id,
                'metadata' => [
                    'order_number' => $order->order_number,
                    'refund_amount' => $amount,
                ],
            ]);
        });
    }

    /**
     * Vendor-initiated cancellation (before cutoff): settle vendor charges and
     * restore the admin pass-through ledger immediately. Safe to call again —
     * idempotent. Customer refund approval uses walletMode "none" so this is
     * not repeated when the admin later approves the refund request.
     */
    public function settleVendorCancellationWallets(Payment $payment): void
    {
        $this->debitVendorFullyForCancellation($payment);
    }

    /**
     * When the VENDOR is the one cancelling a booking (before or after its
     * cutoff), they bear the full cost — their own payable AND the
     * commission the platform would otherwise have kept — rather than the
     * usual split reversal (see debitFromRefund()). Under the legacy ledger
     * model the admin wallet's original commission-earning credit is left
     * completely untouched; the platform keeps it regardless of why the
     * vendor cancelled.
     *
     * The two components are booked as two SEPARATE debits — the vendor's
     * own payable (CATEGORY_CANCELLATION_CHARGE) and the commission they now
     * cover (CATEGORY_COMMISSION_CHARGE) — never merged into one lump
     * amount, the same way a late-cancellation penalty already gets its own
     * row instead of being folded in here. Neither is clamped to the
     * vendor's current balance — a vendor-caused cancellation can
     * legitimately put their wallet into debt.
     */
    public function debitVendorFullyForCancellation(Payment $payment): void
    {
        $payment->loadMissing('order.tour');

        $order = $payment->order;
        $tour = $order?->tour;

        if (! $order || ! $tour?->vendor_id) {
            return;
        }

        $vendor = User::query()->find($tour->vendor_id);

        if (! $vendor) {
            return;
        }

        DB::transaction(function () use ($payment, $order, $vendor) {
            $alreadyCharged = WalletTransaction::query()
                ->where('reference_type', Payment::class)
                ->where('reference_id', $payment->id)
                ->where('category', WalletTransaction::CATEGORY_CANCELLATION_CHARGE)
                ->exists();

            if ($alreadyCharged) {
                return;
            }

            $vendorWallet = $this->getOrCreateWallet($vendor);
            $vendorWallet = Wallet::query()->lockForUpdate()->find($vendorWallet->id);

            $vendorPayable = (int) $order->vendor_payable;
            $commission = (int) $order->commission_amount;

            if (($vendorPayable + $commission) <= 0) {
                return;
            }

            $original = WalletTransaction::query()
                ->where('wallet_id', $vendorWallet->id)
                ->where('reference_type', Payment::class)
                ->where('reference_id', $payment->id)
                ->where('category', WalletTransaction::CATEGORY_BOOKING)
                ->lockForUpdate()
                ->first();

            $original?->update(['status' => WalletTransaction::STATUS_REVERSED]);

            $owner = $this->platformOwner();
            $useNewLedger = $this->hasNewLedgerModel($payment);
            $adminWallet = null;

            if ($useNewLedger && $owner) {
                $adminWallet = $this->getOrCreateWallet($owner, 'admin');
                $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);
            }

            if ($vendorPayable > 0) {
                $vendorWallet->decrement('balance', $vendorPayable);
                $vendorWallet->refresh();

                WalletTransaction::query()->create([
                    'wallet_id' => $vendorWallet->id,
                    'type' => WalletTransaction::TYPE_DEBIT,
                    'category' => WalletTransaction::CATEGORY_CANCELLATION_CHARGE,
                    'status' => WalletTransaction::STATUS_COMPLETED,
                    'amount' => $vendorPayable,
                    'balance_after' => $vendorWallet->ledgerTotalCents(),
                    'currency' => $vendorWallet->currency,
                    'description' => "Cancellation deduction for order {$order->order_number}",
                    'reference_type' => Payment::class,
                    'reference_id' => $payment->id,
                    'metadata' => [
                        'order_number' => $order->order_number,
                        'vendor_payable' => $vendorPayable,
                    ],
                ]);

                // Under the legacy ledger model the admin wallet is
                // intentionally left untouched here — the platform keeps its
                // original commission regardless of the vendor's decision to
                // cancel. Under the new pass-through model, admin already
                // paid this exact amount OUT of its own balance at payment
                // time (CATEGORY_VENDOR_PAYOUT), so it needs to flow back in
                // for the books to balance once debitAdminForRefund() later
                // sends the customer's refund back out — same category as
                // the no-fault ("split") reversal, since it's the identical
                // kind of amount moving for the identical reason.
                if ($adminWallet) {
                    $adminWallet->increment('balance', $vendorPayable);
                    $adminWallet->refresh();

                    WalletTransaction::query()->create([
                        'wallet_id' => $adminWallet->id,
                        'type' => WalletTransaction::TYPE_CREDIT,
                        'category' => WalletTransaction::CATEGORY_VENDOR_PAYOUT_REVERSAL,
                        'status' => WalletTransaction::STATUS_COMPLETED,
                        'amount' => $vendorPayable,
                        'balance_after' => $adminWallet->ledgerTotalCents(),
                        'currency' => $adminWallet->currency,
                        'description' => "Vendor payout reversed for order {$order->order_number}",
                        'reference_type' => Payment::class,
                        'reference_id' => $payment->id,
                        'metadata' => [
                            'order_number' => $order->order_number,
                            'reversed_payout' => $vendorPayable,
                        ],
                    ]);
                }
            }

            if ($commission > 0) {
                $vendorWallet->decrement('balance', $commission);
                $vendorWallet->refresh();

                WalletTransaction::query()->create([
                    'wallet_id' => $vendorWallet->id,
                    'type' => WalletTransaction::TYPE_DEBIT,
                    'category' => WalletTransaction::CATEGORY_COMMISSION_CHARGE,
                    'status' => WalletTransaction::STATUS_COMPLETED,
                    'amount' => $commission,
                    'balance_after' => $vendorWallet->ledgerTotalCents(),
                    'currency' => $vendorWallet->currency,
                    'description' => "Commission covered for order {$order->order_number}",
                    'reference_type' => Payment::class,
                    'reference_id' => $payment->id,
                    'metadata' => [
                        'order_number' => $order->order_number,
                        'commission_amount' => $commission,
                    ],
                ]);

                // Same reasoning as above, but for the commission portion —
                // under the legacy model the platform's original commission
                // credit is simply left alone (no separate recovery needed).
                if ($adminWallet) {
                    $adminWallet->increment('balance', $commission);
                    $adminWallet->refresh();

                    WalletTransaction::query()->create([
                        'wallet_id' => $adminWallet->id,
                        'type' => WalletTransaction::TYPE_CREDIT,
                        'category' => WalletTransaction::CATEGORY_CANCELLATION_RECOVERY,
                        'status' => WalletTransaction::STATUS_COMPLETED,
                        'amount' => $commission,
                        'balance_after' => $adminWallet->ledgerTotalCents(),
                        'currency' => $adminWallet->currency,
                        'description' => "Commission recovered from vendor for order {$order->order_number}",
                        'reference_type' => Payment::class,
                        'reference_id' => $payment->id,
                        'metadata' => [
                            'order_number' => $order->order_number,
                            'commission_amount' => $commission,
                        ],
                    ]);
                }
            }
        });
    }

    /**
     * Debits a vendor wallet for a late-cancellation penalty and credits the
     * same amount to the platform admin wallet. This is a NEW debit — not a
     * reversal of an earlier credit — so it does not reuse reverseWalletCredit().
     * The vendor wallet is allowed to go negative (a real debt, offset by
     * future earnings); the admin wallet never goes negative here.
     *
     * $penaltyAmountCents lets an admin override the computed
     * percent-of-order amount with an exact dollar figure (e.g. from an
     * editable field in the approval UI); omitting it keeps the percent-based
     * calculation, exactly as before.
     */
    public function applyVendorCancellationPenalty(Order $order, float $penaltyPercent, ?int $penaltyAmountCents = null): void
    {
        $penaltyAmount = $penaltyAmountCents ?? (int) round(
            ((int) $order->vendor_payable + (int) $order->commission_amount) * (max(0, $penaltyPercent) / 100)
        );

        if ($penaltyAmount <= 0) {
            return;
        }

        $order->loadMissing('tour');
        $vendorId = $order->tour?->vendor_id;

        if (! $vendorId) {
            return;
        }

        $vendor = User::query()->find($vendorId);

        if (! $vendor) {
            return;
        }

        DB::transaction(function () use ($order, $vendor, $penaltyAmount) {
            $alreadyApplied = WalletTransaction::query()
                ->where('reference_type', Order::class)
                ->where('reference_id', $order->id)
                ->where('category', WalletTransaction::CATEGORY_CANCELLATION_PENALTY)
                ->where('type', WalletTransaction::TYPE_DEBIT)
                ->exists();

            if ($alreadyApplied) {
                return;
            }

            $vendorWallet = $this->getOrCreateWallet($vendor);
            $vendorWallet = Wallet::query()->lockForUpdate()->find($vendorWallet->id);

            // No clamping — the vendor wallet is allowed to go negative.
            $vendorWallet->decrement('balance', $penaltyAmount);
            $vendorWallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $vendorWallet->id,
                'type' => WalletTransaction::TYPE_DEBIT,
                'category' => WalletTransaction::CATEGORY_CANCELLATION_PENALTY,
                'status' => WalletTransaction::STATUS_COMPLETED,
                'amount' => $penaltyAmount,
                'balance_after' => $vendorWallet->ledgerTotalCents(),
                'currency' => $vendorWallet->currency,
                'description' => "Late cancellation penalty for order {$order->order_number}",
                'reference_type' => Order::class,
                'reference_id' => $order->id,
                'metadata' => [
                    'order_number' => $order->order_number,
                    'penalty_amount' => $penaltyAmount,
                ],
            ]);

            $owner = $this->platformOwner();

            if (! $owner) {
                // No platform owner configured to receive the penalty — the
                // vendor is still penalized (debit above already applied),
                // there is simply nowhere to credit the other side.
                return;
            }

            $adminWallet = $this->getOrCreateWallet($owner, 'admin');
            $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);

            $adminWallet->increment('balance', $penaltyAmount);
            $adminWallet->increment('total_earned', $penaltyAmount);
            $adminWallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $adminWallet->id,
                'type' => WalletTransaction::TYPE_CREDIT,
                'category' => WalletTransaction::CATEGORY_CANCELLATION_PENALTY_CREDIT,
                'status' => WalletTransaction::STATUS_COMPLETED,
                'amount' => $penaltyAmount,
                'balance_after' => $adminWallet->ledgerTotalCents(),
                'currency' => $adminWallet->currency,
                'description' => "Late cancellation penalty from order {$order->order_number}",
                'reference_type' => Order::class,
                'reference_id' => $order->id,
                'metadata' => [
                    'order_number' => $order->order_number,
                    'penalty_amount' => $penaltyAmount,
                ],
            ]);
        });
    }

    /**
     * Reverses a single wallet's original credit for a payment (vendor
     * booking earning or admin commission earning), deducting from whichever
     * bucket the money currently sits in — pending_amount if the credit
     * hasn't been released yet, balance if it has — and recording one new
     * debit transaction for the reversal. Idempotent: skips if a reversal
     * row already exists, or if no original credit is found for this wallet.
     */
    private function reverseWalletCredit(
        Payment $payment,
        Order $order,
        Wallet $wallet,
        string $creditCategory,
        string $refundCategory,
        string $description,
    ): void {
        $alreadyReversed = WalletTransaction::query()
            ->where('wallet_id', $wallet->id)
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->where('category', $refundCategory)
            ->exists();

        if ($alreadyReversed) {
            return;
        }

        $original = WalletTransaction::query()
            ->where('wallet_id', $wallet->id)
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->where('category', $creditCategory)
            ->lockForUpdate()
            ->first();

        if (! $original) {
            return;
        }

        $amount = (int) $original->amount;
        $wasPending = $original->status === WalletTransaction::STATUS_PENDING;

        if ($wasPending) {
            $deduct = min($wallet->pending_amount, $amount);
            $wallet->decrement('pending_amount', $deduct);
            $original->update(['status' => WalletTransaction::STATUS_REVERSED]);
        } else {
            $deduct = min($wallet->balance, $amount);
            $wallet->decrement('balance', $deduct);
        }

        $wallet->refresh();

        WalletTransaction::query()->create([
            'wallet_id' => $wallet->id,
            'type' => WalletTransaction::TYPE_DEBIT,
            'category' => $refundCategory,
            'status' => WalletTransaction::STATUS_COMPLETED,
            'amount' => $deduct,
            'balance_after' => $wallet->ledgerTotalCents(),
            'currency' => $wallet->currency,
            'description' => $description,
            'reference_type' => Payment::class,
            'reference_id' => $payment->id,
            'metadata' => [
                'order_number' => $order->order_number,
                'original_credit' => $amount,
                'original_status' => $wasPending ? WalletTransaction::STATUS_PENDING : WalletTransaction::STATUS_COMPLETED,
            ],
        ]);
    }

    public function updatePayoutMethod(User $user, array $data): Wallet
    {
        $wallet = $this->getOrCreateWallet($user);

        $wallet->update([
            'payout_method' => $data['payout_method'] ?? 'bank_transfer',
            'bank_name' => $data['bank_name'] ?? null,
            'account_holder' => $data['account_holder'] ?? null,
            'account_number' => $data['account_number'] ?? null,
            'routing_number' => $data['routing_number'] ?? null,
            'swift_code' => $data['swift_code'] ?? null,
        ]);

        return $wallet->fresh();
    }

    /**
     * @deprecated Vendor payouts are processed via monthly settlement invoices.
     */
    public function requestWithdrawal(User $user, float $amount, ?string $note = null): Withdrawal
    {
        $wallet = $this->getOrCreateWallet($user);
        $amountCents = (int) round($amount * 100);

        if (! $wallet->hasPayoutMethod()) {
            throw ValidationException::withMessages([
                'payout_method' => ['Add your bank details before requesting a withdrawal.'],
            ]);
        }

        if ($amountCents < $this->minWithdrawalAmount()) {
            throw ValidationException::withMessages([
                'amount' => ['Minimum withdrawal is $'.number_format($this->minWithdrawalAmount() / 100, 2).'.'],
            ]);
        }

        if ($amountCents > $wallet->balance) {
            throw ValidationException::withMessages([
                'amount' => ['Insufficient available balance.'],
            ]);
        }

        $fee = (int) round($amountCents * ($this->withdrawalFeePercent() / 100));
        $net = max(0, $amountCents - $fee);

        return DB::transaction(function () use ($wallet, $amountCents, $fee, $net, $note) {
            $wallet->decrement('balance', $amountCents);
            $wallet->refresh();

            $withdrawal = Withdrawal::query()->create([
                'wallet_id' => $wallet->id,
                'withdrawal_number' => Withdrawal::generateNumber(),
                'amount' => $amountCents,
                'fee' => $fee,
                'net_amount' => $net,
                'currency' => $wallet->currency,
                'status' => Withdrawal::STATUS_PENDING,
                'payout_method' => $wallet->payout_method ?? 'bank_transfer',
                'payout_details' => [
                    'bank_name' => $wallet->bank_name,
                    'account_holder' => $wallet->account_holder,
                    'account_number_masked' => $wallet->maskedAccountNumber(),
                    'routing_number' => $wallet->routing_number,
                    'swift_code' => $wallet->swift_code,
                ],
                'vendor_note' => $note,
            ]);

            WalletTransaction::query()->create([
                'wallet_id' => $wallet->id,
                'type' => WalletTransaction::TYPE_DEBIT,
                'category' => WalletTransaction::CATEGORY_WITHDRAWAL,
                'amount' => $amountCents,
                'balance_after' => $wallet->ledgerTotalCents(),
                'currency' => $wallet->currency,
                'description' => "Withdrawal request {$withdrawal->withdrawal_number}",
                'reference_type' => Withdrawal::class,
                'reference_id' => $withdrawal->id,
                'metadata' => [
                    'withdrawal_number' => $withdrawal->withdrawal_number,
                    'fee' => $fee,
                    'net_amount' => $net,
                ],
            ]);

            return $withdrawal;
        });
    }

    public function paginateTransactions(User $user, int $perPage, string $type = 'vendor', ?Request $request = null): LengthAwarePaginator
    {
        $wallet = $this->getOrCreateWallet($user, $type);

        if ($type === 'admin') {
            $this->syncLedgerRunningBalances($wallet);
        }

        $query = $wallet->transactions()->latest();

        if ($request !== null) {
            $this->applyTransactionFilters($query, $request);
        }

        return $query->paginate($perPage);
    }

    private function applyTransactionFilters(Builder|Relation $query, Request $request): void
    {
        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function (Builder $builder) use ($search) {
                $builder->where('description', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%")
                    ->orWhere('metadata->order_number', 'like', "%{$search}%")
                    ->orWhere('metadata->withdrawal_number', 'like', "%{$search}%");
            });
        }

        $type = $request->string('type')->toString();
        if (in_array($type, [WalletTransaction::TYPE_CREDIT, WalletTransaction::TYPE_DEBIT], true)) {
            $query->where('type', $type);
        }

        $category = $request->string('category')->toString();
        if ($category !== '' && $category !== 'all') {
            $query->where('category', $category);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->date('date_to'));
        }
    }

    public function paginateWithdrawals(User $user, int $perPage, string $type = 'vendor', ?Request $request = null): LengthAwarePaginator
    {
        $wallet = $this->getOrCreateWallet($user, $type);

        $query = $wallet->withdrawals()->latest();

        if ($request !== null) {
            $this->applyWithdrawalFilters($query, $request);
        }

        return $query->paginate($perPage);
    }

    private function applyWithdrawalFilters(Builder|Relation $query, Request $request): void
    {
        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where('withdrawal_number', 'like', "%{$search}%");
        }

        $status = strtolower($request->string('status')->toString());
        if (in_array($status, [
            Withdrawal::STATUS_PENDING,
            Withdrawal::STATUS_PROCESSING,
            Withdrawal::STATUS_COMPLETED,
            Withdrawal::STATUS_REJECTED,
        ], true)) {
            $query->where('status', $status);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->date('date_to'));
        }
    }

    public function adminStats(): array
    {
        $base = Withdrawal::query();

        return [
            'total' => (clone $base)->count(),
            'pending' => (clone $base)->where('status', Withdrawal::STATUS_PENDING)->count(),
            'processing' => (clone $base)->where('status', Withdrawal::STATUS_PROCESSING)->count(),
            'completed' => (clone $base)->where('status', Withdrawal::STATUS_COMPLETED)->count(),
            'rejected' => (clone $base)->where('status', Withdrawal::STATUS_REJECTED)->count(),
            'pending_amount' => round(
                (clone $base)->whereIn('status', [
                    Withdrawal::STATUS_PENDING,
                    Withdrawal::STATUS_PROCESSING,
                ])->sum('amount') / 100,
                2
            ),
            'completed_amount' => round(
                (clone $base)->where('status', Withdrawal::STATUS_COMPLETED)->sum('net_amount') / 100,
                2
            ),
        ];
    }

    public function adminPaginateWithdrawals(array $filters, int $perPage): LengthAwarePaginator
    {
        return Withdrawal::query()
            ->with(['wallet.user.vendorProfile'])
            ->when(! empty($filters['status']) && $filters['status'] !== 'All Status', function ($query) use ($filters) {
                $status = strtolower($filters['status']);
                $query->where('status', $status);
            })
            ->when(! empty($filters['search']), function ($query) use ($filters) {
                $search = $filters['search'];
                $query->where(function ($builder) use ($search) {
                    $builder->where('withdrawal_number', 'like', "%{$search}%")
                        ->orWhereHas('wallet.user', function ($userQuery) use ($search) {
                            $userQuery->where('name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        })
                        ->orWhereHas('wallet.user.vendorProfile', function ($profileQuery) use ($search) {
                            $profileQuery->where('business_name', 'like', "%{$search}%");
                        });
                });
            })
            ->when(! empty($filters['date_from']), function ($query) use ($filters) {
                $query->whereDate('created_at', '>=', $filters['date_from']);
            })
            ->when(! empty($filters['date_to']), function ($query) use ($filters) {
                $query->whereDate('created_at', '<=', $filters['date_to']);
            })
            ->latest()
            ->paginate($perPage);
    }

    public function markWithdrawalProcessing(Withdrawal $withdrawal): Withdrawal
    {
        if ($withdrawal->status !== Withdrawal::STATUS_PENDING) {
            throw ValidationException::withMessages([
                'status' => ['Only pending withdrawal requests can be marked as processing.'],
            ]);
        }

        $withdrawal->update(['status' => Withdrawal::STATUS_PROCESSING]);

        return $withdrawal->fresh(['wallet.user.vendorProfile']);
    }

    public function completeWithdrawal(Withdrawal $withdrawal, ?string $adminNote = null): Withdrawal
    {
        if (! in_array($withdrawal->status, [Withdrawal::STATUS_PENDING, Withdrawal::STATUS_PROCESSING], true)) {
            throw ValidationException::withMessages([
                'status' => ['This withdrawal cannot be completed.'],
            ]);
        }

        return DB::transaction(function () use ($withdrawal, $adminNote) {
            $wallet = $withdrawal->wallet;
            $wallet->increment('total_withdraw', $withdrawal->amount);

            $withdrawal->update([
                'status' => Withdrawal::STATUS_COMPLETED,
                'admin_note' => $adminNote,
                'processed_at' => now(),
            ]);

            return $withdrawal->fresh(['wallet.user.vendorProfile']);
        });
    }

    public function rejectWithdrawal(Withdrawal $withdrawal, string $adminNote): Withdrawal
    {
        if (! in_array($withdrawal->status, [Withdrawal::STATUS_PENDING, Withdrawal::STATUS_PROCESSING], true)) {
            throw ValidationException::withMessages([
                'status' => ['This withdrawal cannot be rejected.'],
            ]);
        }

        return DB::transaction(function () use ($withdrawal, $adminNote) {
            $wallet = $withdrawal->wallet;
            $wallet->increment('balance', $withdrawal->amount);
            $wallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $wallet->id,
                'type' => WalletTransaction::TYPE_CREDIT,
                'category' => WalletTransaction::CATEGORY_ADJUSTMENT,
                'amount' => $withdrawal->amount,
                'balance_after' => $wallet->ledgerTotalCents(),
                'currency' => $wallet->currency,
                'description' => "Withdrawal rejected — {$withdrawal->withdrawal_number}",
                'reference_type' => Withdrawal::class,
                'reference_id' => $withdrawal->id,
                'metadata' => [
                    'withdrawal_number' => $withdrawal->withdrawal_number,
                    'reason' => $adminNote,
                ],
            ]);

            $withdrawal->update([
                'status' => Withdrawal::STATUS_REJECTED,
                'admin_note' => $adminNote,
                'processed_at' => now(),
            ]);

            return $withdrawal->fresh(['wallet.user.vendorProfile']);
        });
    }

    /**
     * When a settlement invoice is created (net > 0), move funds from the
     * vendor wallet into the platform admin wallet until payout or rejection.
     */
    public function holdSettlementInvoice(VendorSettlementInvoice $invoice): void
    {
        $amount = (int) $invoice->net_amount;

        if ($amount <= 0) {
            return;
        }

        $vendor = User::query()->find($invoice->vendor_id);

        if (! $vendor) {
            return;
        }

        DB::transaction(function () use ($invoice, $vendor, $amount) {
            $alreadyHeld = WalletTransaction::query()
                ->where('reference_type', VendorSettlementInvoice::class)
                ->where('reference_id', $invoice->id)
                ->where('category', WalletTransaction::CATEGORY_SETTLEMENT_HOLD)
                ->where('type', WalletTransaction::TYPE_DEBIT)
                ->exists();

            if ($alreadyHeld) {
                return;
            }

            $vendorWallet = $this->getOrCreateWallet($vendor);
            $vendorWallet = Wallet::query()->lockForUpdate()->find($vendorWallet->id);

            $vendorWallet->decrement('balance', $amount);
            $vendorWallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $vendorWallet->id,
                'type' => WalletTransaction::TYPE_DEBIT,
                'category' => WalletTransaction::CATEGORY_SETTLEMENT_HOLD,
                'status' => WalletTransaction::STATUS_COMPLETED,
                'amount' => $amount,
                'balance_after' => $vendorWallet->ledgerTotalCents(),
                'currency' => $vendorWallet->currency,
                'description' => "Settlement hold {$invoice->invoice_number}",
                'reference_type' => VendorSettlementInvoice::class,
                'reference_id' => $invoice->id,
                'metadata' => [
                    'invoice_number' => $invoice->invoice_number,
                    'period' => $invoice->periodLabel(),
                ],
            ]);

            $owner = $this->platformOwner();

            if (! $owner) {
                return;
            }

            $adminWallet = $this->getOrCreateWallet($owner, 'admin');
            $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);

            $adminWallet->increment('balance', $amount);
            $adminWallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $adminWallet->id,
                'type' => WalletTransaction::TYPE_CREDIT,
                'category' => WalletTransaction::CATEGORY_SETTLEMENT_HOLD_CREDIT,
                'status' => WalletTransaction::STATUS_COMPLETED,
                'amount' => $amount,
                'balance_after' => $adminWallet->ledgerTotalCents(),
                'currency' => $adminWallet->currency,
                'description' => "Settlement hold from {$invoice->invoice_number}",
                'reference_type' => VendorSettlementInvoice::class,
                'reference_id' => $invoice->id,
                'metadata' => [
                    'invoice_number' => $invoice->invoice_number,
                    'vendor_id' => $invoice->vendor_id,
                ],
            ]);
        });
    }

    public function settlementInvoiceHoldApplied(VendorSettlementInvoice $invoice): bool
    {
        return WalletTransaction::query()
            ->where('reference_type', VendorSettlementInvoice::class)
            ->where('reference_id', $invoice->id)
            ->where('category', WalletTransaction::CATEGORY_SETTLEMENT_HOLD)
            ->where('type', WalletTransaction::TYPE_DEBIT)
            ->exists();
    }

    /**
     * Admin approves payout: funds leave the admin escrow wallet (vendor was
     * already debited at invoice creation).
     */
    public function releaseSettlementInvoicePayout(VendorSettlementInvoice $invoice): void
    {
        $amount = (int) $invoice->net_amount;

        if ($amount <= 0) {
            return;
        }

        if (! $this->settlementInvoiceHoldApplied($invoice)) {
            return;
        }

        DB::transaction(function () use ($invoice, $amount) {
            $alreadyReleased = WalletTransaction::query()
                ->where('reference_type', VendorSettlementInvoice::class)
                ->where('reference_id', $invoice->id)
                ->where('category', WalletTransaction::CATEGORY_SETTLEMENT_PAYOUT)
                ->where('type', WalletTransaction::TYPE_DEBIT)
                ->exists();

            if ($alreadyReleased) {
                return;
            }

            $owner = $this->platformOwner();

            if (! $owner) {
                throw ValidationException::withMessages([
                    'platform' => ['Platform owner wallet is not configured.'],
                ]);
            }

            $adminWallet = $this->getOrCreateWallet($owner, 'admin');
            $adminWallet = Wallet::query()->lockForUpdate()->find($adminWallet->id);

            if ($amount > $adminWallet->balance) {
                throw ValidationException::withMessages([
                    'balance' => ['Admin escrow balance is insufficient for this settlement payout.'],
                ]);
            }

            $adminWallet->decrement('balance', $amount);
            $adminWallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $adminWallet->id,
                'type' => WalletTransaction::TYPE_DEBIT,
                'category' => WalletTransaction::CATEGORY_SETTLEMENT_PAYOUT,
                'status' => WalletTransaction::STATUS_COMPLETED,
                'amount' => $amount,
                'balance_after' => $adminWallet->ledgerTotalCents(),
                'currency' => $adminWallet->currency,
                'description' => "Settlement payout {$invoice->invoice_number}",
                'reference_type' => VendorSettlementInvoice::class,
                'reference_id' => $invoice->id,
                'metadata' => [
                    'invoice_number' => $invoice->invoice_number,
                    'vendor_id' => $invoice->vendor_id,
                ],
            ]);

            $vendor = User::query()->findOrFail($invoice->vendor_id);
            $vendorWallet = $this->getOrCreateWallet($vendor);
            $vendorWallet = Wallet::query()->lockForUpdate()->find($vendorWallet->id);
            $vendorWallet->increment('total_withdraw', $amount);
        });
    }

    /**
     * Legacy invoices created before escrow holds: debit vendor on payout.
     */
    public function debitVendorSettlementPayoutLegacy(VendorSettlementInvoice $invoice): void
    {
        $amount = (int) $invoice->net_amount;

        if ($amount <= 0 || $this->settlementInvoiceHoldApplied($invoice)) {
            return;
        }

        DB::transaction(function () use ($invoice, $amount) {
            $exists = WalletTransaction::query()
                ->where('reference_type', VendorSettlementInvoice::class)
                ->where('reference_id', $invoice->id)
                ->where('category', WalletTransaction::CATEGORY_SETTLEMENT_PAYOUT)
                ->where('type', WalletTransaction::TYPE_DEBIT)
                ->exists();

            if ($exists) {
                return;
            }

            $vendor = User::query()->findOrFail($invoice->vendor_id);
            $vendorWallet = $this->getOrCreateWallet($vendor);
            $vendorWallet = Wallet::query()->lockForUpdate()->find($vendorWallet->id);

            if ($amount > $vendorWallet->balance) {
                throw ValidationException::withMessages([
                    'balance' => ['Vendor wallet balance is insufficient for this settlement payout.'],
                ]);
            }

            $vendorWallet->decrement('balance', $amount);
            $vendorWallet->increment('total_withdraw', $amount);
            $vendorWallet->refresh();

            WalletTransaction::query()->create([
                'wallet_id' => $vendorWallet->id,
                'type' => WalletTransaction::TYPE_DEBIT,
                'category' => WalletTransaction::CATEGORY_SETTLEMENT_PAYOUT,
                'status' => WalletTransaction::STATUS_COMPLETED,
                'amount' => $amount,
                'balance_after' => $vendorWallet->ledgerTotalCents(),
                'currency' => $vendorWallet->currency,
                'description' => "Settlement payout {$invoice->invoice_number}",
                'reference_type' => VendorSettlementInvoice::class,
                'reference_id' => $invoice->id,
                'metadata' => [
                    'invoice_number' => $invoice->invoice_number,
                    'period' => $invoice->periodLabel(),
                ],
            ]);
        });
    }
}
