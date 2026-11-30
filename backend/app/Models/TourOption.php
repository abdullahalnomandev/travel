<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TourOption extends Model
{
    protected $fillable = [
        'tour_id',
        'name',
        'description',
        'duration',
        'price',
        'currency',
        'is_active',
        'bokun_rate_id',
        'bokun_start_time_ids',
        'bokun_pricing_category_ids',
        'min_per_booking',
        'max_per_booking',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'is_active' => 'boolean',
            'bokun_rate_id' => 'integer',
            'bokun_start_time_ids' => 'array',
            'bokun_pricing_category_ids' => 'array',
            'min_per_booking' => 'integer',
            'max_per_booking' => 'integer',
        ];
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function minGuests(): int
    {
        return max(1, (int) ($this->min_per_booking ?: 1));
    }

    public function maxGuests(?int $tourMax = null): ?int
    {
        $max = $this->max_per_booking ? (int) $this->max_per_booking : null;

        if ($tourMax && $tourMax > 0) {
            $max = $max ? min($max, $tourMax) : $tourMax;
        }

        return $max && $max > 0 ? $max : null;
    }
}
