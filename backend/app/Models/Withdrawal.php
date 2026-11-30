<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Withdrawal extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_PROCESSING = 'processing';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'wallet_id',
        'withdrawal_number',
        'amount',
        'fee',
        'net_amount',
        'currency',
        'status',
        'payout_method',
        'payout_details',
        'vendor_note',
        'admin_note',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'fee' => 'integer',
            'net_amount' => 'integer',
            'payout_details' => 'array',
            'processed_at' => 'datetime',
        ];
    }

    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'wallet_id');
    }

    public function getRouteKeyName(): string
    {
        return 'withdrawal_number';
    }

    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            self::STATUS_PROCESSING => 'Processing',
            self::STATUS_COMPLETED => 'Completed',
            self::STATUS_REJECTED => 'Rejected',
            default => 'Pending',
        };
    }

    public static function generateNumber(): string
    {
        do {
            $number = 'WD-'.strtoupper(Str::random(8));
        } while (self::query()->where('withdrawal_number', $number)->exists());

        return $number;
    }
}
