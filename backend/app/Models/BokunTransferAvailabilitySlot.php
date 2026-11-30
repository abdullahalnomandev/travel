<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BokunTransferAvailabilitySlot extends Model
{
    protected $fillable = [
        'tour_id',
        'bokun_id',
        'travel_date',
        'bokun_rate_id',
        'start_time_id',
        'start_time',
        'currency',
        'price_cents',
        'child_price_cents',
        'availability_count',
        'unlimited',
        'sold_out',
        'is_active',
        'synced_at',
    ];

    protected function casts(): array
    {
        return [
            'bokun_id' => 'integer',
            'travel_date' => 'date',
            'bokun_rate_id' => 'integer',
            'start_time_id' => 'integer',
            'price_cents' => 'integer',
            'child_price_cents' => 'integer',
            'availability_count' => 'integer',
            'unlimited' => 'boolean',
            'sold_out' => 'boolean',
            'is_active' => 'boolean',
            'synced_at' => 'datetime',
        ];
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }
}
