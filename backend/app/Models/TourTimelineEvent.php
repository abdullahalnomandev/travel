<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TourTimelineEvent extends Model
{
    public const ACTOR_ADMIN = 'admin';

    public const ACTOR_SYSTEM = 'system';

    public const VISIBILITY_ALL = 'all';

    public const VISIBILITY_ADMIN = 'admin';

    public const TYPE_BOKUN_SYNCED = 'bokun_synced';

    public const TYPE_BOKUN_UPDATED = 'bokun_updated';

    public const TYPE_BOKUN_REMOVED = 'bokun_removed';

    public const TYPE_ITEM_MODIFIED = 'item_modified';

    public const TYPE_STATUS_CHANGED = 'status_changed';

    public const TYPE_SUSPENDED = 'suspended';

    public const TYPE_REINSTATED = 'reinstated';

    protected $fillable = [
        'tour_id',
        'event_type',
        'actor_type',
        'actor_id',
        'actor_name',
        'message',
        'metadata',
        'visibility',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
        ];
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    public function scopeVisibleToVendor(Builder $query): Builder
    {
        return $query->where('visibility', self::VISIBILITY_ALL);
    }

    public function title(): string
    {
        return match ($this->event_type) {
            self::TYPE_BOKUN_SYNCED => 'Synced from Bókun',
            self::TYPE_BOKUN_UPDATED => 'Updated from Bókun',
            self::TYPE_BOKUN_REMOVED => 'Removed from Bókun',
            self::TYPE_ITEM_MODIFIED => 'Tour updated',
            self::TYPE_STATUS_CHANGED => 'Status changed',
            self::TYPE_SUSPENDED => 'Suspended',
            self::TYPE_REINSTATED => 'Reinstated',
            default => ucfirst(str_replace('_', ' ', (string) $this->event_type)),
        };
    }
}
