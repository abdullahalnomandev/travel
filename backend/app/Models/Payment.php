<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class Payment extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_PAID = 'paid';

    public const STATUS_FAILED = 'failed';

    public const STATUS_REFUNDED = 'refunded';

    protected $fillable = [
        'order_id',
        'transaction_number',
        'stripe_session_id',
        'stripe_payment_intent_id',
        'stripe_customer_id',
        'stripe_charge_id',
        'stripe_refund_id',
        'amount',
        'refund_amount',
        'currency',
        'payment_method',
        'payment_method_type',
        'card_brand',
        'card_last4',
        'status',
        'paid_at',
        'refunded_at',
        'receipt_url',
        'stripe_checkout_url',
        'stripe_payment_status',
        'failure_message',
        'stripe_metadata',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'refund_amount' => 'integer',
            'paid_at' => 'datetime',
            'refunded_at' => 'datetime',
            'stripe_metadata' => 'array',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function scopeForAdminDashboard(Builder $query): Builder
    {
        return $query->whereHas('order', fn (Builder $orderQuery) => $orderQuery->forAdminDashboard());
    }

    public function getAdminStatusLabelAttribute(): string
    {
        return \App\Support\PaymentDashboardStatus::dbToLabel((string) $this->status);
    }

    public function getDisplayMethodAttribute(): string
    {
        if ($this->card_brand && $this->card_last4) {
            return ucfirst($this->card_brand).' •••• '.$this->card_last4;
        }

        if ($this->payment_method_type) {
            return ucfirst(str_replace('_', ' ', $this->payment_method_type));
        }

        return ucfirst($this->payment_method ?? 'stripe');
    }

    public function getRouteKeyName(): string
    {
        return 'transaction_number';
    }

    public function isRefundable(): bool
    {
        return $this->status === self::STATUS_PAID;
    }

    public function refundReviewStatus(): ?string
    {
        $review = $this->stripe_metadata['refund_review'] ?? null;

        if (! is_array($review)) {
            return null;
        }

        $status = $review['status'] ?? null;

        return is_string($status) ? strtolower($status) : null;
    }

    public function isRefundReviewRejected(): bool
    {
        return $this->refundReviewStatus() === 'rejected';
    }

    public function markRefundReviewRejected(?string $adminNote = null): void
    {
        $metadata = $this->stripe_metadata ?? [];
        $metadata['refund_review'] = [
            'status' => 'rejected',
            'rejected_at' => now()->toIso8601String(),
            'admin_note' => $adminNote,
        ];

        $this->update(['stripe_metadata' => $metadata]);
    }

    public function clearRefundReview(): void
    {
        $metadata = $this->stripe_metadata ?? [];

        if (! array_key_exists('refund_review', $metadata)) {
            return;
        }

        unset($metadata['refund_review']);
        $this->update(['stripe_metadata' => $metadata]);
    }

    public function scopeRefundReviewRejected(Builder $query): Builder
    {
        return $query
            ->where('status', self::STATUS_PAID)
            ->where('stripe_metadata->refund_review->status', 'rejected');
    }

    public static function generateTransactionNumber(): string
    {
        do {
            $number = 'TXN-'.strtoupper(Str::random(8));
        } while (self::query()->where('transaction_number', $number)->exists());

        return $number;
    }
}
