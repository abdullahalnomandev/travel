<?php

namespace App\Support;

/**
 * Delivery rules for transactional email.
 *
 * fixed   — always sent to that audience (admin UI shows switch ON, locked).
 * dynamic — gated by the mapped admin notification setting.
 */
class EmailNotificationRules
{
    public const MODE_FIXED = 'fixed';

    public const MODE_DYNAMIC = 'dynamic';

    public const AUDIENCE_CUSTOMER = 'customer';

    public const AUDIENCE_VENDOR = 'vendor';

    public const AUDIENCE_ADMIN = 'admin';

    /**
     * @return array<string, array<string, string>>
     */
    public static function deliveryMatrix(): array
    {
        return [
            'welcome_email' => [
                self::AUDIENCE_CUSTOMER => self::MODE_FIXED,
            ],
            'vendor_registration_welcome' => [
                self::AUDIENCE_VENDOR => self::MODE_FIXED,
            ],
            'new_customer_registration' => [
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
            'new_vendor_registration' => [
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
            'vendor_verification_submitted' => [
                self::AUDIENCE_ADMIN => self::MODE_FIXED,
            ],
            'vendor_verification_status' => [
                self::AUDIENCE_VENDOR => self::MODE_FIXED,
            ],
            'tour_submitted' => [
                self::AUDIENCE_ADMIN => self::MODE_FIXED,
            ],
            'tour_approval_rejection' => [
                self::AUDIENCE_VENDOR => self::MODE_FIXED,
            ],
            'order_confirmed' => [
                self::AUDIENCE_CUSTOMER => self::MODE_FIXED,
            ],
            'order_received' => [
                self::AUDIENCE_VENDOR => self::MODE_FIXED,
            ],
            'new_order' => [
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
            'order_cancelled' => [
                self::AUDIENCE_CUSTOMER => self::MODE_FIXED,
                self::AUDIENCE_VENDOR => self::MODE_FIXED,
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
            'vendor_cancellation_request' => [
                self::AUDIENCE_ADMIN => self::MODE_FIXED,
            ],
            'cancellation_request_status' => [
                self::AUDIENCE_CUSTOMER => self::MODE_FIXED,
                self::AUDIENCE_VENDOR => self::MODE_FIXED,
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
            'payment_refund_confirmation' => [
                self::AUDIENCE_CUSTOMER => self::MODE_FIXED,
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
            'settlement_invoice_details' => [
                self::AUDIENCE_VENDOR => self::MODE_DYNAMIC,
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
            'settlement_invoice_paid' => [
                self::AUDIENCE_VENDOR => self::MODE_DYNAMIC,
                self::AUDIENCE_ADMIN => self::MODE_DYNAMIC,
            ],
        ];
    }

    public static function mode(string $emailType, string $audience): ?string
    {
        return self::deliveryMatrix()[$emailType][$audience] ?? null;
    }

    /**
     * Admin settings keys that are always enabled and cannot be turned off in the panel.
     *
     * @return list<string>
     */
    public static function lockedNotificationSettingKeys(): array
    {
        return [
            'email_welcome_to_customers',
            'email_vendor_registration_welcome',
            'email_order_confirmation',
            'email_payment_refund_confirmation',
            'email_vendor_verification_submitted',
            'email_vendor_verification_status',
            'email_tour_submitted',
            'email_tour_approval_rejection',
            'email_order_received',
            'email_order_cancelled_notice',
            'email_vendor_cancellation_request',
            'email_cancellation_vendor_decision',
            'email_cancellation_request_status',
        ];
    }

    /**
     * @param  array<string, mixed>  $notifications
     * @return array<string, mixed>
     */
    public static function enforceLockedNotificationSettings(array $notifications): array
    {
        foreach (self::lockedNotificationSettingKeys() as $key) {
            $notifications[$key] = true;
        }

        return $notifications;
    }

    /**
     * Vendor account email preference keys that cannot be disabled in vendor settings.
     *
     * @return list<string>
     */
    public static function lockedVendorPreferenceKeys(): array
    {
        return [
            'email_vendor_registration_welcome',
            'email_order_received',
            'email_tour_approval_rejection',
            'email_vendor_verification_status',
            'email_cancellation_vendor_decision',
        ];
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @return array<string, mixed>
     */
    public static function enforceLockedVendorPreferences(array $preferences): array
    {
        foreach (self::lockedVendorPreferenceKeys() as $key) {
            $preferences[$key] = true;
        }

        return $preferences;
    }

    /**
     * Customer account email preference keys that cannot be disabled in customer settings.
     *
     * @return list<string>
     */
    public static function lockedCustomerPreferenceKeys(): array
    {
        return [
            'email_welcome_email',
            'email_order_confirmation',
            'email_payment_refund_confirmation',
            'email_cancellation_request_status',
            'email_order_cancelled_notice',
        ];
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @return array<string, mixed>
     */
    public static function enforceLockedCustomerPreferences(array $preferences): array
    {
        foreach (self::lockedCustomerPreferenceKeys() as $key) {
            $preferences[$key] = true;
        }

        return $preferences;
    }

    /**
     * @param  list<string>  $snakeKeys
     * @return list<string>
     */
    public static function preferenceKeysToCamel(array $snakeKeys): array
    {
        return array_values(array_map(
            static fn (string $key) => lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $key)))),
            $snakeKeys,
        ));
    }

    /**
     * Maps internal email type + audience to the admin settings key used for dynamic toggles.
     */
    public static function adminSettingKey(string $emailType, string $audience): ?string
    {
        return match ($emailType) {
            'welcome_email' => 'email_welcome_to_customers',
            'vendor_registration_welcome' => 'email_vendor_registration_welcome',
            'new_customer_registration' => 'email_new_customer_registration',
            'new_vendor_registration' => 'email_new_vendor_registration',
            'vendor_verification_submitted' => 'email_vendor_verification_submitted',
            'vendor_verification_status' => 'email_vendor_verification_status',
            'tour_submitted' => 'email_tour_submitted',
            'tour_approval_rejection' => 'email_tour_approval_rejection',
            'order_confirmed' => 'email_order_confirmation',
            'order_received' => 'email_order_received',
            'new_order' => 'new_order',
            'order_cancelled' => $audience === self::AUDIENCE_ADMIN ? 'cancellation' : 'email_order_cancelled_notice',
            'vendor_cancellation_request' => 'email_vendor_cancellation_request',
            'cancellation_request_status' => match ($audience) {
                self::AUDIENCE_CUSTOMER => 'email_cancellation_request_status',
                self::AUDIENCE_VENDOR => 'email_cancellation_vendor_decision',
                self::AUDIENCE_ADMIN => 'cancellation',
                default => null,
            },
            'payment_refund_confirmation' => $audience === self::AUDIENCE_ADMIN
                ? 'cancellation'
                : 'email_payment_refund_confirmation',
            'settlement_invoice_details' => 'email_settlement_invoice_details',
            'settlement_invoice_paid' => $audience === self::AUDIENCE_ADMIN
                ? 'email_settlement_invoice_paid_admin'
                : 'email_settlement_invoice_paid_vendor',
            default => null,
        };
    }
}
