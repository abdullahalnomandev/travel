<?php

namespace App\Support;

class RateLimitMessages
{
    public static function humanizeRetryAfter(int $seconds): string
    {
        if ($seconds <= 1) {
            return '1 second';
        }

        if ($seconds < 60) {
            return "{$seconds} seconds";
        }

        $minutes = (int) ceil($seconds / 60);

        return $minutes === 1 ? '1 minute' : "{$minutes} minutes";
    }

    public static function couponValidate(int $seconds): string
    {
        $wait = self::humanizeRetryAfter($seconds);

        return "You've tried too many coupon codes. Please wait {$wait} before trying again.";
    }

    public static function orderCreate(int $seconds): string
    {
        $wait = self::humanizeRetryAfter($seconds);

        return "Too many booking attempts. Please wait {$wait} before trying again.";
    }

    public static function authLogin(int $seconds): string
    {
        $wait = self::humanizeRetryAfter($seconds);

        return "Too many login attempts. Please wait {$wait} before trying again.";
    }

    /**
     * @param  array<string, mixed>  $headers
     * @return array{message: string, retry_after: int, error: string}
     */
    public static function payload(string $message, array $headers): array
    {
        return [
            'message' => $message,
            'retry_after' => (int) ($headers['Retry-After'] ?? 60),
            'error' => 'rate_limit_exceeded',
        ];
    }
}
