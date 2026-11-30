<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActivityLog extends Model
{
    public const ACTION_CREATED = 'Created';

    public const ACTION_UPDATED = 'Updated';

    public const ACTION_DELETED = 'Deleted';

    public const ACTION_LOGIN = 'Login';

    public const ACTION_REGISTERED = 'Registered';

    public const ACTION_STATUS_CHANGE = 'Status Change';

    public const ACTION_SUBMITTED = 'Submitted';

    public const ACTION_APPROVED = 'Approved';

    public const ACTION_REJECTED = 'Rejected';

    public const ACTION_REFUNDED = 'Refunded';

    public const ACTION_PAID = 'Paid';

    public const MODULE_AUTH = 'Auth';

    public const MODULE_ORDERS = 'Orders';

    public const MODULE_PAYMENTS = 'Payments';

    public const MODULE_TOURS = 'Tours';

    public const MODULE_CUSTOMERS = 'Customers';

    public const MODULE_COUPONS = 'Coupons';

    public const MODULE_CATEGORIES = 'Categories';

    public const MODULE_VENDORS = 'Vendors';

    public const MODULE_MESSAGES = 'Messages';

    public const MODULE_NEWSLETTER = 'Newsletter';

    public const MODULE_REVIEWS = 'Reviews';

    public const MODULE_SETTINGS = 'Settings';

    protected $fillable = [
        'user_id',
        'actor_name',
        'actor_role',
        'module',
        'action',
        'description',
        'ip_address',
        'user_agent',
        'subject_type',
        'subject_id',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
