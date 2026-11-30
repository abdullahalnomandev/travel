<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    public const TYPE_USER_REGISTERED = 'user_registered';

    public const TYPE_WELCOME = 'welcome';

    public const TYPE_ORDER_CREATED = 'order_created';

    public const TYPE_ORDER_PAID = 'order_paid';

    public const TYPE_ORDER_CANCELLED = 'order_cancelled';

    public const TYPE_ORDER_STATUS_UPDATED = 'order_status_updated';

    public const TYPE_PAYMENT_RECEIVED = 'payment_received';

    public const TYPE_PAYMENT_REFUNDED = 'payment_refunded';

    public const TYPE_REVIEW_CREATED = 'review_created';

    public const TYPE_SUPPORT_MESSAGE = 'support_message';

    public const TYPE_VENDOR_WITHDRAWAL_PROCESSING = 'vendor_withdrawal_processing';

    public const TYPE_VENDOR_WITHDRAWAL_COMPLETED = 'vendor_withdrawal_completed';

    public const TYPE_VENDOR_WITHDRAWAL_REJECTED = 'vendor_withdrawal_rejected';

    public const CATEGORY_USERS = 'users';

    public const CATEGORY_ACCOUNT = 'account';

    public const CATEGORY_ORDERS = 'orders';

    public const CATEGORY_PAYMENTS = 'payments';

    public const CATEGORY_REVIEWS = 'reviews';

    public const CATEGORY_MESSAGES = 'messages';

    protected $fillable = [
        'user_id',
        'type',
        'category',
        'title',
        'message',
        'action_url',
        'data',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'data' => 'array',
            'read_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isRead(): bool
    {
        return $this->read_at !== null;
    }

    public function markAsRead(): void
    {
        if (! $this->isRead()) {
            $this->update(['read_at' => now()]);
        }
    }
}
