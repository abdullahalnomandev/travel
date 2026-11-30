<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Support\AdminPermissions;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'google_id',
        'password',
        'address',
        'phone',
        'role',
        'admin_role_id',
        'permissions',
        'status',
        'is_owner',
        'notification_preferences',
        'email_verified_at',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'permissions' => 'array',
            'notification_preferences' => 'array',
            'is_owner' => 'boolean',
        ];
    }

    public function adminRole(): BelongsTo
    {
        return $this->belongsTo(AdminRole::class, 'admin_role_id');
    }

    public function favoriteTours()
    {
        return $this->belongsToMany(Tour::class, 'tour_favorites')->withTimestamps();
    }

    public static function defaultNotificationPreferences(): array
    {
        return [
            // In-app notification preferences
            'desktop_enabled' => true,
            'booking_updates' => true,
            'promotions' => false,
            'newsletter' => true,
            'orders' => true,
            'payments' => true,
            'reviews' => true,

            // Email notification preferences for customers
            'email_order_confirmation' => true,
            'email_order_ready_for_review' => true,
            'email_payment_refund_confirmation' => true,
            'email_cancellation_request_status' => true,
            'email_order_cancelled_notice' => true,
            'email_welcome_email' => true,
            'email_suspicious_activity_alerts' => false,
            'email_newsletter' => true,

            // Email notification preferences for vendors
            'email_tour_approval_rejection' => true,
            'email_vendor_verification_status' => true,
            'email_withdrawal_status_updates' => true,
            'email_settlement_invoice_details' => true,
            'email_settlement_invoice_paid_vendor' => true,
            'email_new_review_notification' => true,
            'email_order_received' => true,
            'email_vendor_registration_welcome' => true,
            'email_cancellation_vendor_decision' => true,
        ];
    }

    /**
     * Maps EmailNotificationService's $emailType keys to the preference keys
     * actually stored in notification_preferences (and used by the settings UIs).
     */
    private const EMAIL_TYPE_PREFERENCE_MAP = [
        'order_confirmed' => 'email_order_confirmation',
        'order_ready_for_review' => 'email_order_ready_for_review',
        'payment_refund_confirmation' => 'email_payment_refund_confirmation',
        'cancellation_request_status' => 'email_cancellation_request_status',
        'welcome_email' => 'email_welcome_email',
        'suspicious_activity_alerts' => 'email_suspicious_activity_alerts',
        'newsletter_subscription_confirmation' => 'email_newsletter',
        'tour_approval_rejection' => 'email_tour_approval_rejection',
        'vendor_verification_status' => 'email_vendor_verification_status',
        'withdrawal_status_updates' => 'email_withdrawal_status_updates',
        'settlement_invoice_details' => 'email_settlement_invoice_details',
        'new_review_notification' => 'email_new_review_notification',
        'order_received' => 'email_order_received',
        'vendor_registration_welcome' => 'email_vendor_registration_welcome',
        'settlement_invoice_paid' => 'email_settlement_invoice_paid_vendor',
    ];

    public function resolvedNotificationPreferences(): array
    {
        return array_merge(
            self::defaultNotificationPreferences(),
            $this->notification_preferences ?? [],
        );
    }

    public function wantsNotificationCategory(string $category): bool
    {
        $preferences = $this->resolvedNotificationPreferences();

        return match ($category) {
            UserNotification::CATEGORY_ORDERS => (bool) ($preferences['orders'] ?? true)
                && (bool) ($preferences['booking_updates'] ?? true),
            UserNotification::CATEGORY_PAYMENTS => (bool) ($preferences['payments'] ?? true)
                && (bool) ($preferences['booking_updates'] ?? true),
            UserNotification::CATEGORY_REVIEWS => (bool) ($preferences['reviews'] ?? true),
            UserNotification::CATEGORY_ACCOUNT => (bool) ($preferences['newsletter'] ?? true),
            default => true,
        };
    }

    public function wantsEmailNotification(string $preference): bool
    {
        $key = self::EMAIL_TYPE_PREFERENCE_MAP[$preference] ?? $preference;
        $preferences = $this->resolvedNotificationPreferences();

        return (bool) ($preferences[$key] ?? true);
    }

    public function resolvedPermissions(): array
    {
        if ($this->isAdmin()) {
            return AdminPermissions::ALL;
        }

        if ($this->isManager() && $this->relationLoaded('adminRole') && $this->adminRole) {
            return $this->adminRole->permissions ?? [];
        }

        if ($this->isManager() && $this->admin_role_id) {
            return $this->adminRole?->permissions ?? $this->permissions ?? [];
        }

        return $this->permissions ?? [];
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isManager(): bool
    {
        return $this->role === 'manager';
    }

    public function isVendor(): bool
    {
        return in_array($this->role, ['vendor', 'vandor'], true);
    }

    public function hasVerifiedEmail(): bool
    {
        return $this->email_verified_at !== null;
    }

    public function canAccessAdmin(): bool
    {
        return $this->isAdmin() || $this->isManager();
    }

    public function hasAdminPermission(string $permission): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        if (! $this->isManager()) {
            return false;
        }

        return in_array($permission, $this->resolvedPermissions(), true);
    }

    public function canManageManagers(): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return $this->hasAdminPermission('managers');
    }

    public function toAuthArray(): array
    {
        if ($this->isManager() && $this->admin_role_id && ! $this->relationLoaded('adminRole')) {
            $this->load('adminRole');
        }

        $data = $this->only([
            'id',
            'name',
            'email',
            'address',
            'phone',
            'role',
            'status',
            'is_owner',
            'created_at',
            'updated_at',
        ]);

        $data['email_verified'] = $this->hasVerifiedEmail();
        $data['email_verified_at'] = $this->email_verified_at?->toIso8601String();

        if ($this->canAccessAdmin()) {
            $data['permissions'] = $this->resolvedPermissions();
            $data['admin_role_id'] = $this->admin_role_id;
        }

        return $data;
    }
}
