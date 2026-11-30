<?php

return [

  /*
  |--------------------------------------------------------------------------
  | Coupon validation (POST /api/coupons/validate)
  |--------------------------------------------------------------------------
  */
  'coupon_validate' => [
    'max_attempts' => (int) env('RATE_LIMIT_COUPON_VALIDATE', 8),
    'decay_minutes' => (int) env('RATE_LIMIT_COUPON_VALIDATE_DECAY', 1),
  ],

  /*
  |--------------------------------------------------------------------------
  | Order creation (POST /api/orders)
  |--------------------------------------------------------------------------
  */
  'order_create' => [
    'max_attempts' => (int) env('RATE_LIMIT_ORDER_CREATE', 5),
    'decay_minutes' => (int) env('RATE_LIMIT_ORDER_CREATE_DECAY', 1),
  ],

  /*
  |--------------------------------------------------------------------------
  | Auth login (POST /api/auth/login)
  |--------------------------------------------------------------------------
  */
  'auth_login' => [
    'max_attempts' => (int) env('RATE_LIMIT_AUTH_LOGIN', 5),
    'decay_minutes' => (int) env('RATE_LIMIT_AUTH_LOGIN_DECAY', 1),
  ],

];
