<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class WalletTransaction extends Model
{
    public const TYPE_CREDIT = 'credit';

    public const TYPE_DEBIT = 'debit';

    public const CATEGORY_BOOKING = 'booking_earning';

    public const CATEGORY_REFUND = 'booking_refund';

    public const CATEGORY_WITHDRAWAL = 'withdrawal';

    public const CATEGORY_ADJUSTMENT = 'adjustment';

    public const CATEGORY_COMMISSION = 'commission_earning';

    public const CATEGORY_COMMISSION_REFUND = 'commission_refund';

    public const CATEGORY_CANCELLATION_PENALTY = 'cancellation_penalty';

    /**
     * The admin-wallet side of a cancellation penalty. A distinct category
     * from CATEGORY_CANCELLATION_PENALTY is required (not just cosmetic):
     * the wallet_transactions unique index is on
     * (reference_type, reference_id, category) table-wide — not scoped per
     * wallet — the same way CATEGORY_COMMISSION/CATEGORY_COMMISSION_REFUND
     * already have to stay distinct from CATEGORY_BOOKING/CATEGORY_REFUND
     * for the same reason.
     */
    public const CATEGORY_CANCELLATION_PENALTY_CREDIT = 'cancellation_penalty_credit';

    /**
     * A vendor-initiated cancellation's own-payable charge — the vendor's
     * share of their original booking earning, taken back — distinct from
     * CATEGORY_REFUND, which reverses the same kind of amount when a
     * CUSTOMER cancels instead. Labeling this "Refund" would read backwards
     * to a vendor: it's money being taken from them, not given back. Kept
     * separate from CATEGORY_COMMISSION_CHARGE below (the commission portion
     * the vendor ALSO covers) rather than merged into one lump debit, so the
     * two reasons for the deduction are visible as their own rows.
     */
    public const CATEGORY_CANCELLATION_CHARGE = 'cancellation_charge';

    /**
     * The commission portion of a vendor-at-fault cancellation charge — the
     * platform's commission that the vendor now covers, on top of their own
     * payable (CATEGORY_CANCELLATION_CHARGE above). A separate row for the
     * same reason CATEGORY_CANCELLATION_PENALTY is separate from it: each
     * distinct reason for a deduction gets its own line, never merged.
     */
    public const CATEGORY_COMMISSION_CHARGE = 'commission_charge';

    /**
     * Double-entry ledger categories for the admin wallet acting as the
     * platform's clearing account: the full customer payment lands here
     * first (CATEGORY_PAYMENT_RECEIVED), the vendor's share is immediately
     * paid back out (CATEGORY_VENDOR_PAYOUT) — netting to the commission,
     * same ending balance as the old commission-only credit. On a no-fault
     * cancellation the vendor's share flows back in (CATEGORY_VENDOR_PAYOUT_REVERSAL);
     * on a vendor-at-fault cancellation the same CATEGORY_VENDOR_PAYOUT_REVERSAL
     * flows back in for the vendor's own payable, plus a separate
     * CATEGORY_CANCELLATION_RECOVERY credit for the commission portion the
     * vendor now covers (mirroring CATEGORY_COMMISSION_CHARGE on their side).
     * Whenever the actual refund reaches the customer, the full amount
     * finally leaves the admin wallet (CATEGORY_REFUND_PAYOUT). These only
     * apply to payments processed after this ledger model shipped — see
     * WalletService::hasNewLedgerModel().
     */
    public const CATEGORY_PAYMENT_RECEIVED = 'payment_received';

    public const CATEGORY_VENDOR_PAYOUT = 'vendor_payout';

    public const CATEGORY_VENDOR_PAYOUT_REVERSAL = 'vendor_payout_reversal';

    public const CATEGORY_CANCELLATION_RECOVERY = 'cancellation_recovery';

    public const CATEGORY_REFUND_PAYOUT = 'refund_payout';

    /** Platform subsidy when an admin-issued coupon reduces what the customer pays. */
    public const CATEGORY_COUPON_DISCOUNT = 'coupon_discount';

    /** Vendor's own coupon — deducted from their booking earning in the ledger. */
    public const CATEGORY_VENDOR_COUPON_DISCOUNT = 'vendor_coupon_discount';

    /**
     * Admin-wallet disclosure when a vendor-funded coupon reduced the order;
     * does not change the admin balance (vendor absorbs the discount).
     */
    public const CATEGORY_VENDOR_COUPON = 'vendor_coupon';

    public const CATEGORY_SETTLEMENT_HOLD = 'settlement_hold';

    public const CATEGORY_SETTLEMENT_HOLD_CREDIT = 'settlement_hold_credit';

    public const CATEGORY_SETTLEMENT_HOLD_REVERSAL = 'settlement_hold_reversal';

    public const CATEGORY_SETTLEMENT_HOLD_REVERSAL_DEBIT = 'settlement_hold_reversal_debit';

    public const CATEGORY_SETTLEMENT_PAYOUT = 'settlement_payout';

    public const STATUS_PENDING = 'pending';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_REVERSED = 'reversed';

    protected $fillable = [
        'wallet_id',
        'type',
        'category',
        'status',
        'amount',
        'balance_after',
        'currency',
        'description',
        'reference_type',
        'reference_id',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'balance_after' => 'integer',
            'metadata' => 'array',
        ];
    }

    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'wallet_id');
    }

    /**
     * Single source of truth for the human-readable category label, shared
     * by both the vendor and admin wallet transaction resources.
     */
    public function categoryLabel(): string
    {
        return match ($this->category) {
            self::CATEGORY_BOOKING => 'Booking earning',
            self::CATEGORY_REFUND => 'Refund',
            self::CATEGORY_WITHDRAWAL => 'Withdrawal',
            self::CATEGORY_ADJUSTMENT => 'Adjustment',
            self::CATEGORY_COMMISSION => 'Commission earning',
            self::CATEGORY_COMMISSION_REFUND => 'Commission refund',
            self::CATEGORY_CANCELLATION_PENALTY => 'Cancellation penalty',
            self::CATEGORY_CANCELLATION_PENALTY_CREDIT => 'Cancellation penalty received',
            self::CATEGORY_CANCELLATION_CHARGE => 'Cancellation deduction',
            self::CATEGORY_COMMISSION_CHARGE => 'Commission covered',
            self::CATEGORY_PAYMENT_RECEIVED => 'Order received',
            self::CATEGORY_VENDOR_PAYOUT => 'Vendor payout (less platform commission)',
            self::CATEGORY_VENDOR_PAYOUT_REVERSAL => 'Vendor payout reversed',
            self::CATEGORY_CANCELLATION_RECOVERY => 'Commission recovered',
            self::CATEGORY_REFUND_PAYOUT => 'Customer refund issued',
            self::CATEGORY_COUPON_DISCOUNT => 'Discount / coupon',
            self::CATEGORY_VENDOR_COUPON_DISCOUNT => 'Discount / coupon',
            self::CATEGORY_VENDOR_COUPON => 'Vendor coupon / discount',
            self::CATEGORY_SETTLEMENT_HOLD => 'Settlement hold',
            self::CATEGORY_SETTLEMENT_HOLD_CREDIT => 'Settlement hold received',
            self::CATEGORY_SETTLEMENT_HOLD_REVERSAL => 'Settlement hold released',
            self::CATEGORY_SETTLEMENT_HOLD_REVERSAL_DEBIT => 'Settlement hold returned',
            self::CATEGORY_SETTLEMENT_PAYOUT => 'Settlement payout',
            default => Str::headline((string) $this->category),
        };
    }
}
