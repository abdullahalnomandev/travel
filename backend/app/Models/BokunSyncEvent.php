<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BokunSyncEvent extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'sync_run_id',
        'level',
        'stage',
        'message',
        'context',
    ];

    protected function casts(): array
    {
        return [
            'context' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function run(): BelongsTo
    {
        return $this->belongsTo(BokunSyncRun::class, 'sync_run_id');
    }
}
