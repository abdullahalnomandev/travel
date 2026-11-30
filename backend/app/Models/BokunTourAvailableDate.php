<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BokunTourAvailableDate extends Model
{
    protected $fillable = [
        'tour_id',
        'bokun_id',
        'date',
    ];

    protected function casts(): array
    {
        return [
            'bokun_id' => 'integer',
            'date' => 'date',
        ];
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }
}
