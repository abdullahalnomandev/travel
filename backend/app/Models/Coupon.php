<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Coupon extends Model
{
    public const TYPE_PERCENTAGE = 'percentage';

    public const TYPE_FIXED = 'fixed';

    protected $fillable = [
        'vendor_id',
        'created_by',
        'code',
        'type',
        'value',
        'min_purchase',
        'usage_limit',
        'used_count',
        'starts_at',
        'expires_at',
        'is_disabled',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'integer',
            'min_purchase' => 'integer',
            'usage_limit' => 'integer',
            'used_count' => 'integer',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
            'is_disabled' => 'boolean',
        ];
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'vendor_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function scopeForAdmin(Builder $query): Builder
    {
        return $query->whereNull('vendor_id');
    }

    public function scopeForVendor(Builder $query, int $vendorId): Builder
    {
        return $query->where('vendor_id', $vendorId);
    }

    public function isAdminCoupon(): bool
    {
        return $this->vendor_id === null;
    }

    public function isVendorCoupon(): bool
    {
        return $this->vendor_id !== null;
    }

    public function getComputedStatusAttribute(): string
    {
        if ($this->is_disabled) {
            return 'Disabled';
        }

        if ($this->hasReachedUsageLimit()) {
            return 'Reached';
        }

        if ($this->expires_at && $this->expires_at->isPast()) {
            return 'Expired';
        }

        if ($this->starts_at && $this->starts_at->isFuture()) {
            return 'Scheduled';
        }

        return 'Active';
    }

    public function hasReachedUsageLimit(): bool
    {
        return $this->usage_limit !== null && $this->used_count >= $this->usage_limit;
    }

    public function isRedeemable(): bool
    {
        return $this->computed_status === 'Active';
    }
}
