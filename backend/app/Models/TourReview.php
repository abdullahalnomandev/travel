<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TourReview extends Model
{
    public const STATUS_PUBLISHED = 'published';

    public const STATUS_HIDDEN = 'hidden';

    /** @deprecated Legacy rows only; treat as hidden in admin UI. */
    public const STATUS_PENDING = 'pending';

    /** @deprecated Legacy rows only; treat as hidden in admin UI. */
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'tour_id',
        'user_id',
        'order_id',
        'customer_name',
        'customer_email',
        'customer_avatar',
        'country',
        'rating',
        'scores',
        'comment',
        'reviewed_at',
        'source_name',
        'source_url',
        'source_logo',
        'images',
        'vendor_response',
        'vendor_responded_at',
        'status',
        'is_flagged',
        'is_admin_managed',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'scores' => 'array',
            'images' => 'array',
            'reviewed_at' => 'date',
            'vendor_responded_at' => 'datetime',
            'is_flagged' => 'boolean',
            'is_admin_managed' => 'boolean',
        ];
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function isPublished(): bool
    {
        return $this->status === self::STATUS_PUBLISHED;
    }

    public function isHiddenFromPublic(): bool
    {
        return ! $this->isPublished();
    }

    public function adminVisibilityLabel(): string
    {
        return $this->isPublished() ? 'Published' : 'Hidden';
    }

    public function displayDate(): ?\Illuminate\Support\Carbon
    {
        return $this->reviewed_at ?? $this->created_at;
    }
}
