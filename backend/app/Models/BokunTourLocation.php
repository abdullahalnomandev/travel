<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BokunTourLocation extends Model
{
    protected $fillable = [
        'tour_id',
        'bokun_id',
        'place_type',
        'bokun_pickup_place_id',
        'location',
        'title',
        'address',
        'is_active',
        'synced_at',
    ];

    protected function casts(): array
    {
        return [
            'bokun_id' => 'integer',
            'bokun_pickup_place_id' => 'integer',
            'is_active' => 'boolean',
            'synced_at' => 'datetime',
        ];
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }
}
