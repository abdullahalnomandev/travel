<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Wallet extends Model
{
    protected $fillable = [
        'user_id',
        'type',
        'balance',
        'pending_amount',
        'hold_amount',
        'total_earned',
        'total_withdraw',
        'total_fees',
        'currency',
        'payout_method',
        'bank_name',
        'account_holder',
        'account_number',
        'routing_number',
        'swift_code',
    ];

    protected function casts(): array
    {
        return [
            'balance' => 'integer',
            'pending_amount' => 'integer',
            'hold_amount' => 'integer',
            'total_earned' => 'integer',
            'total_withdraw' => 'integer',
            'total_fees' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }

    public function withdrawals(): HasMany
    {
        return $this->hasMany(Withdrawal::class);
    }

    /** Withdrawable + pending + hold — the figure shown as “total” in the admin wallet. */
    public function ledgerTotalCents(): int
    {
        return (int) $this->balance + (int) $this->pending_amount + (int) $this->hold_amount;
    }

    public function hasPayoutMethod(): bool
    {
        return filled($this->bank_name)
            && filled($this->account_holder)
            && filled($this->account_number);
    }

    public function maskedAccountNumber(): ?string
    {
        if (! $this->account_number) {
            return null;
        }

        $len = strlen($this->account_number);

        if ($len <= 4) {
            return str_repeat('•', $len);
        }

        return str_repeat('•', $len - 4).substr($this->account_number, -4);
    }
}
