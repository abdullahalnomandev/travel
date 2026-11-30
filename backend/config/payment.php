<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Dummy payment gateway (local development)
    |--------------------------------------------------------------------------
    |
    | Checkout may use payment_method=dummy to mark orders paid without Stripe.
    | This is available only when APP_ENV is local — never in staging or production.
    |
    */

    'dummy' => env('APP_ENV', 'production') === 'local',

    /*
    |--------------------------------------------------------------------------
    | Checkout currency
    |--------------------------------------------------------------------------
    |
    | ISO 4217 code used for orders, Stripe Checkout, and public tour pricing
    | labels. Site checkout is USD-only (not tied to BOKUN_CURRENCY).
    |
    */

    'currency' => 'USD',

];
