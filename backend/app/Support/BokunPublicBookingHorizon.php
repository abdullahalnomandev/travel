<?php

namespace App\Support;

/** Public UI bookable range (hero, transport filter, tour detail) — aligned with Bókun live window. */
final class BokunPublicBookingHorizon
{
    public static function days(): int
    {
        return max(1, (int) config('services.bokun.booking_calendar_days', 90));
    }

    public static function maxDateString(): string
    {
        return now()->addDays(self::days())->toDateString();
    }

    public static function isBookableDay(string $date): bool
    {
        $date = trim($date);
        if ($date === '' || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            return false;
        }

        $today = now()->toDateString();

        return $date >= $today && $date <= self::maxDateString();
    }
}
