<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'frontend' => [
        'url' => env('FRONTEND_URL', 'http://localhost:4000'),
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
    ],

    'google_translate' => [
        'key' => env('GOOGLE_TRANSLATE_API_KEY'),
    ],

    /** Admin blog "Generate from English" — free MyMemory API (no GCP billing). */
    'blog_translation' => [
        'mymemory_contact' => env('MYMEMORY_CONTACT_EMAIL'),
    ],

    'stripe' => [
        'key' => env('STRIPE_KEY'),
        'secret' => env('STRIPE_SECRET'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        'frontend_url' => env('FRONTEND_URL', 'http://localhost:4000'),
    ],

    'rapyd' => [
        'access_key' => env('RAPYD_ACCESS_KEY'),
        'secret_key' => env('RAPYD_SECRET_KEY'),
        'base_url' => env('RAPYD_BASE_URL', 'https://sandboxapi.rapyd.net'),
        // When FRONTEND_URL is localhost, Rapyd rejects it (Postman uses https://example.com/…).
        'local_complete_url' => env('RAPYD_LOCAL_COMPLETE_URL', 'https://example.com/complete'),
        'local_cancel_url' => env('RAPYD_LOCAL_CANCEL_URL', 'https://example.com/cancel'),
    ],

    'vendor_wallet' => [
        'platform_commission_percent' => (float) env('VENDOR_PLATFORM_COMMISSION', 10),
        'min_withdrawal_amount' => (int) env('VENDOR_MIN_WITHDRAWAL', 5000),
        'withdrawal_fee_percent' => (float) env('VENDOR_WITHDRAWAL_FEE', 0),
    ],

    'refunds' => [
        'processing_hours' => (int) env('REFUND_PROCESSING_HOURS', 48),
    ],

    'bokun' => [
        'base_url' => env('BOKUN_BASE_URL', 'https://api.bokun.io'),
        'currency' => env('BOKUN_CURRENCY', 'USD'),
        'lang' => env('BOKUN_LANG', 'EN'),
        // Local env never reserves or confirms on Bókun — inventory calls stay local-only.
        'skip_booking' => env('BOKUN_SKIP_BOOKING', false),
        // How far ahead to pull Bókun availabilities during admin sync (locations + bookable dates).
        'sync_availability_days' => (int) env('BOKUN_SYNC_AVAILABILITY_DAYS', 120),
        // Customer-facing calendars / transport date filter (matches tour detail Bókun fetch).
        'booking_calendar_days' => (int) env('BOKUN_BOOKING_CALENDAR_DAYS', 90),
        'availability_cache_seconds' => (int) env('BOKUN_AVAILABILITY_CACHE_SECONDS', 300),
        // Live Bókun fallback window when DB has no dates (route picker); keep small to avoid timeouts.
        'transfer_route_live_days' => (int) env('BOKUN_TRANSFER_ROUTE_LIVE_DAYS', 35),
    ],

    'partnerships' => [
        // Fixed mailbox for business/partnership inquiries — deliberately not
        // the admin-configurable support recipient in AdminSetting, since this
        // is a different audience routed to a different inbox.
        'recipient_email' => env('PARTNERSHIPS_EMAIL', 'partnerships@bestinrometour.com'),
    ],

];
