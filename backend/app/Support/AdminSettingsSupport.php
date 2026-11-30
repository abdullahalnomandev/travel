<?php

namespace App\Support;

use App\Models\AdminSetting;

class AdminSettingsSupport
{
    public const SECTIONS = [
        'general',
        'business',
        'payments',
        'notifications',
        'security',
        'seo',
    ];

    public static function defaults(): array
    {
        return [
            'general' => [
                'logo' => '',
                'site_name' => '',
                'tagline' => '',
                'timezone' => 'UTC',
                'maintenance_mode' => false,
            ],
            'business' => [
                'email' => '',
                'email_label' => '',
                'phone' => '',
                'address' => '',
                'whatsapp' => '',
                'whatsapp_label' => '',
                'contact_aside_title' => '',
                'contact_aside_hint' => '',
                'support_title' => '',
                'support_regions' => [],
                'app_store_url' => '',
                'google_play_url' => '',
                'social' => [
                    'facebook' => '',
                    'instagram' => '',
                    'twitter' => '',
                    'youtube' => '',
                ],
            ],
            'payments' => [
                'currency' => 'USD ($)',
                'tax_rate' => '0',
                'public_key' => '',
                'secret_key' => '',
                'stripe_enabled' => true,
                'cod_enabled' => false,
            ],
            'notifications' => [
                // Customer emails
                'email_order_confirmation' => true,
                'email_order_ready_for_review' => true,
                'email_payment_refund_confirmation' => true,
                'email_cancellation_request_status' => true,
                'email_welcome_to_customers' => true,
                'email_vendor_registration_welcome' => true,
                'email_suspicious_activity_alerts' => false,
                'email_newsletter_subscription_confirmation' => true,

                // Vendor emails
                'email_tour_approval_rejection' => true,
                'email_vendor_verification_status' => true,
                'email_vendor_verification_submitted' => true,
                'email_tour_submitted' => true,
                'email_withdrawal_status_updates' => true,
                'email_settlement_invoice_details' => true,
                'email_settlement_invoice_paid_vendor' => true,
                'email_settlement_invoice_paid_admin' => true,
                'email_new_review_notification' => true,
                'email_order_received' => true,
                'email_order_cancelled_notice' => true,
                'email_vendor_cancellation_request' => true,
                'email_cancellation_vendor_decision' => true,

                // Admin emails
                'email_new_customer_registration' => true,
                'email_new_vendor_registration' => true,
                'email_blog_comment_moderation' => true,

                // System emails (existing)
                'new_booking' => true,
                'new_order' => true,
                'cancellation' => true,
                'new_review' => false,
                'low_availability' => true,
                'new_message' => true,
                'recipient_email' => '',
            ],
            'security' => [
                'two_factor' => false,
            ],
            'seo' => [
                'meta_title' => '',
                'meta_description' => '',
                'keywords' => [],
                'ga_id' => '',
            ],
        ];
    }

    public static function sectionRules(string $section): array
    {
        return match ($section) {
            'general' => [
                'logo' => ['nullable', 'string'],
                'site_name' => ['required', 'string', 'max:255'],
                'tagline' => ['required', 'string', 'max:255'],
                'timezone' => ['required', 'string', 'max:100'],
                'maintenance_mode' => ['sometimes', 'boolean'],
            ],
            'business' => [
                'email' => ['nullable', 'string', 'email', 'max:255'],
                'email_label' => ['nullable', 'string', 'max:100'],
                'phone' => ['nullable', 'string', 'max:50'],
                'address' => ['nullable', 'string', 'max:1000'],
                'whatsapp' => ['nullable', 'string', 'max:50'],
                'whatsapp_label' => ['nullable', 'string', 'max:100'],
                'contact_aside_title' => ['nullable', 'string', 'max:150'],
                'contact_aside_hint' => ['nullable', 'string', 'max:500'],
                'support_title' => ['nullable', 'string', 'max:100'],
                'support_regions' => ['sometimes', 'array'],
                'support_regions.*.region' => ['nullable', 'string', 'max:100'],
                'support_regions.*.phones' => ['nullable', 'array'],
                'support_regions.*.phones.*' => ['nullable', 'string', 'max:50'],
                'app_store_url' => ['nullable', 'string', 'max:500'],
                'google_play_url' => ['nullable', 'string', 'max:500'],
                'social' => ['sometimes', 'array'],
                'social.facebook' => ['nullable', 'string', 'max:255'],
                'social.instagram' => ['nullable', 'string', 'max:255'],
                'social.twitter' => ['nullable', 'string', 'max:255'],
                'social.youtube' => ['nullable', 'string', 'max:255'],
            ],
            'payments' => [
                'currency' => ['required', 'string', 'max:50'],
                'tax_rate' => ['required', 'numeric', 'min:0'],
                'public_key' => ['nullable', 'string', 'max:255'],
                'secret_key' => ['nullable', 'string', 'max:255'],
                'stripe_enabled' => ['sometimes', 'boolean'],
                'cod_enabled' => ['sometimes', 'boolean'],
            ],
            'notifications' => [
                // Customer emails
                'email_order_confirmation' => ['sometimes', 'boolean'],
                'email_order_ready_for_review' => ['sometimes', 'boolean'],
                'email_payment_refund_confirmation' => ['sometimes', 'boolean'],
                'email_cancellation_request_status' => ['sometimes', 'boolean'],
                'email_welcome_to_customers' => ['sometimes', 'boolean'],
                'email_vendor_registration_welcome' => ['sometimes', 'boolean'],
                'email_suspicious_activity_alerts' => ['sometimes', 'boolean'],
                'email_newsletter_subscription_confirmation' => ['sometimes', 'boolean'],

                // Vendor emails
                'email_tour_approval_rejection' => ['sometimes', 'boolean'],
                'email_vendor_verification_status' => ['sometimes', 'boolean'],
                'email_vendor_verification_submitted' => ['sometimes', 'boolean'],
                'email_tour_submitted' => ['sometimes', 'boolean'],
                'email_withdrawal_status_updates' => ['sometimes', 'boolean'],
                'email_settlement_invoice_details' => ['sometimes', 'boolean'],
                'email_settlement_invoice_paid_vendor' => ['sometimes', 'boolean'],
                'email_settlement_invoice_paid_admin' => ['sometimes', 'boolean'],
                'email_new_review_notification' => ['sometimes', 'boolean'],
                'email_order_received' => ['sometimes', 'boolean'],
                'email_order_cancelled_notice' => ['sometimes', 'boolean'],
                'email_vendor_cancellation_request' => ['sometimes', 'boolean'],
                'email_cancellation_vendor_decision' => ['sometimes', 'boolean'],

                // Admin emails
                'email_new_customer_registration' => ['sometimes', 'boolean'],
                'email_new_vendor_registration' => ['sometimes', 'boolean'],
                'email_blog_comment_moderation' => ['sometimes', 'boolean'],

                // System emails (existing)
                'new_booking' => ['sometimes', 'boolean'],
                'new_order' => ['sometimes', 'boolean'],
                'cancellation' => ['sometimes', 'boolean'],
                'new_review' => ['sometimes', 'boolean'],
                'low_availability' => ['sometimes', 'boolean'],
                'new_message' => ['sometimes', 'boolean'],
                'recipient_email' => ['nullable', 'string', 'email', 'max:255'],
            ],
            'security' => [
                'two_factor' => ['sometimes', 'boolean'],
            ],
            'seo' => [
                'meta_title' => ['required', 'string', 'max:255'],
                'meta_description' => ['required', 'string', 'max:1000'],
                'keywords' => ['sometimes', 'array'],
                'keywords.*' => ['nullable', 'string', 'max:100'],
                'ga_id' => ['nullable', 'string', 'max:100'],
            ],
            default => [],
        };
    }

    public static function mergeSection(AdminSetting $setting, string $section): array
    {
        $defaults = self::defaults()[$section] ?? [];
        $stored = $setting->{$section} ?? [];
        $stored = is_array($stored) ? $stored : [];

        $merged = array_replace_recursive($defaults, $stored);

        if ($section === 'business') {
            $merged['support_regions'] = self::normalizeSupportRegions(
                array_key_exists('support_regions', $stored)
                    ? $stored['support_regions']
                    : ($merged['support_regions'] ?? [])
            );
        }

        return $merged;
    }

    public static function toApi(AdminSetting $setting): array
    {
        $payload = [];

        foreach (self::SECTIONS as $section) {
            $payload[$section] = self::sectionToApi($section, self::mergeSection($setting, $section));
        }

        $missing = self::missingFields($payload);
        $payload['missing_fields'] = $missing;
        $payload['is_complete'] = count($missing) === 0;

        return $payload;
    }

    public static function sectionToApi(string $section, array $data): array
    {
        if ($section === 'general' && ! empty($data['logo'])) {
            $data['logo'] = SettingImageStorage::url($data['logo']) ?? $data['logo'];
        }

        $api = self::snakeKeysToCamel($data);

        if ($section === 'business') {
            foreach (['email', 'emailLabel', 'phone', 'address', 'whatsapp', 'whatsappLabel', 'contactAsideTitle', 'contactAsideHint', 'supportTitle', 'appStoreUrl', 'googlePlayUrl'] as $key) {
                if (array_key_exists($key, $api) && $api[$key] === null) {
                    $api[$key] = '';
                }
            }
        }

        if ($section === 'notifications') {
            $api['emailLocks'] = array_map(
                static fn (string $key) => lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $key)))),
                EmailNotificationRules::lockedNotificationSettingKeys(),
            );

            // Legacy "newReview" toggle and vendor review emails share one setting.
            if (array_key_exists('email_new_review_notification', $data)) {
                $api['newReview'] = (bool) $data['email_new_review_notification'];
                $api['emailNewReviewNotification'] = (bool) $data['email_new_review_notification'];
            } elseif (array_key_exists('new_review', $data)) {
                $reviewOn = (bool) $data['new_review'];
                $api['newReview'] = $reviewOn;
                $api['emailNewReviewNotification'] = $reviewOn;
            }
        }

        return $api;
    }

    public static function sectionFromApi(string $section, array $data, ?array $existing = null): array
    {
        $normalized = self::camelKeysToSnake($data);

        if ($section === 'general' && array_key_exists('logo', $normalized)) {
            $normalized['logo'] = SettingImageStorage::store(
                $normalized['logo'] ?? null,
                $existing['logo'] ?? null
            ) ?? '';
        }

        $merged = array_replace_recursive(self::defaults()[$section] ?? [], $normalized);

        if ($section === 'business') {
            $merged['support_regions'] = self::normalizeSupportRegions(
                array_key_exists('support_regions', $normalized)
                    ? $normalized['support_regions']
                    : ($merged['support_regions'] ?? [])
            );
        }

        if ($section === 'notifications') {
            $merged = EmailNotificationRules::enforceLockedNotificationSettings($merged);

            if (
                array_key_exists('new_review', $normalized)
                || array_key_exists('email_new_review_notification', $normalized)
            ) {
                $reviewOn = array_key_exists('new_review', $normalized)
                    ? (bool) ($merged['new_review'] ?? false)
                    : (bool) ($merged['email_new_review_notification'] ?? true);
                $merged['new_review'] = $reviewOn;
                $merged['email_new_review_notification'] = $reviewOn;
            }

            return $merged;
        }

        return $merged;
    }

    public static function normalizeSupportRegions(mixed $regions): array
    {
        if (! is_array($regions)) {
            return [];
        }

        $normalized = [];

        foreach ($regions as $region) {
            if (! is_array($region)) {
                continue;
            }

            $label = trim((string) ($region['region'] ?? ''));
            $phones = $region['phones'] ?? [];

            if (! is_array($phones)) {
                $phones = $phones === null || $phones === '' ? [] : [(string) $phones];
            }

            $phones = array_values(array_filter(
                array_map(static fn ($phone) => trim((string) $phone), $phones),
                static fn ($phone) => $phone !== ''
            ));

            if ($label === '' || count($phones) === 0) {
                continue;
            }

            $normalized[] = [
                'region' => $label,
                'phones' => $phones,
            ];
        }

        return $normalized;
    }

    public static function missingFields(array $payload): array
    {
        $missing = [];

        $checks = [
            ['section' => 'general', 'field' => 'siteName', 'label' => 'Site name'],
            ['section' => 'general', 'field' => 'tagline', 'label' => 'Tagline'],
            ['section' => 'general', 'field' => 'logo', 'label' => 'Logo'],
            ['section' => 'general', 'field' => 'timezone', 'label' => 'Timezone'],
            ['section' => 'business', 'field' => 'email', 'label' => 'Business email'],
            ['section' => 'business', 'field' => 'phone', 'label' => 'Phone number'],
            ['section' => 'business', 'field' => 'address', 'label' => 'Business address'],
            ['section' => 'payments', 'field' => 'currency', 'label' => 'Default currency'],
            ['section' => 'notifications', 'field' => 'recipientEmail', 'label' => 'Notification recipient email'],
            ['section' => 'seo', 'field' => 'metaTitle', 'label' => 'Meta title'],
            ['section' => 'seo', 'field' => 'metaDescription', 'label' => 'Meta description'],
        ];

        foreach ($checks as $check) {
            $value = $payload[$check['section']][$check['field']] ?? null;

            if (
                $check['section'] === 'notifications'
                && $check['field'] === 'recipientEmail'
                && self::isEmptyValue($value)
            ) {
                $businessEmail = $payload['business']['email'] ?? null;
                if (! self::isEmptyValue($businessEmail)) {
                    continue;
                }
            }

            if (self::isEmptyValue($value)) {
                $missing[] = $check;
            }
        }

        $keywords = $payload['seo']['keywords'] ?? [];
        $filledKeywords = array_values(array_filter($keywords, fn ($keyword) => ! self::isEmptyValue($keyword)));

        if (count($filledKeywords) === 0) {
            $missing[] = [
                'section' => 'seo',
                'field' => 'keywords',
                'label' => 'SEO keywords',
            ];
        }

        if (! empty($payload['payments']['stripeEnabled']) && self::isEmptyValue($payload['payments']['publicKey'] ?? null)) {
            $missing[] = [
                'section' => 'payments',
                'field' => 'publicKey',
                'label' => 'Stripe public key',
            ];
        }

        return $missing;
    }

    public static function normalizeInput(array $data): array
    {
        return self::camelKeysToSnake($data);
    }

    /**
     * Merge stored settings with the request and normalize values before validation.
     */
    public static function payloadForValidation(string $section, array $stored, array $requestData): array
    {
        $payload = array_replace_recursive($stored, self::normalizeInput($requestData));

        if ($section === 'business') {
            foreach (['email', 'phone', 'address', 'whatsapp', 'email_label', 'whatsapp_label'] as $key) {
                if (array_key_exists($key, $payload) && is_string($payload[$key]) && trim($payload[$key]) === '') {
                    $payload[$key] = null;
                }
            }

            if (array_key_exists('support_regions', $payload)) {
                $payload['support_regions'] = self::normalizeSupportRegions($payload['support_regions']);
            }
        }

        if ($section === 'notifications' && array_key_exists('recipient_email', $payload)) {
            if (is_string($payload['recipient_email']) && trim($payload['recipient_email']) === '') {
                $payload['recipient_email'] = null;
            }
        }

        return $payload;
    }

    public static function canUpdateSection($user, string $section): bool
    {
        if (! $user) {
            return false;
        }

        if ($section === 'security') {
            return $user->canAccessAdmin();
        }

        return $user->hasAdminPermission('settings');
    }

    private static function isEmptyValue(mixed $value): bool
    {
        if (is_bool($value)) {
            return false;
        }

        if (is_array($value)) {
            return count(array_filter($value, fn ($item) => ! self::isEmptyValue($item))) === 0;
        }

        return trim((string) $value) === '';
    }

    private static function snakeKeysToCamel(array $data): array
    {
        $result = [];

        foreach ($data as $key => $value) {
            $camelKey = lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $key))));

            if (is_array($value) && self::isAssoc($value)) {
                $result[$camelKey] = self::snakeKeysToCamel($value);
            } else {
                $result[$camelKey] = $value;
            }
        }

        return $result;
    }

    private static function camelKeysToSnake(array $data): array
    {
        $result = [];

        foreach ($data as $key => $value) {
            $snakeKey = strtolower(preg_replace('/(?<!^)[A-Z]/', '_$0', $key) ?? $key);

            if (is_array($value) && self::isAssoc($value)) {
                $result[$snakeKey] = self::camelKeysToSnake($value);
            } else {
                $result[$snakeKey] = $value;
            }
        }

        return $result;
    }

    private static function isAssoc(array $array): bool
    {
        return array_keys($array) !== range(0, count($array) - 1);
    }
}
