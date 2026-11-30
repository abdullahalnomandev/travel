<?php

namespace App\Support;

use App\Models\Payment;

final class PaymentDashboardStatus
{
    public static function labelToDb(string $status): ?string
    {
        $normalized = strtolower(trim(str_replace('_', ' ', $status)));

        return match ($normalized) {
            'unpaid', 'pending', 'failed' => Payment::STATUS_PENDING,
            'paid' => Payment::STATUS_PAID,
            'refunded' => Payment::STATUS_REFUNDED,
            default => null,
        };
    }

    /** @return list<string> */
    public static function filterLabels(): array
    {
        return [
            'All payments',
            'Unpaid',
            'Paid',
            'Refunded',
        ];
    }

    public static function dbToLabel(string $dbStatus): string
    {
        return match ($dbStatus) {
            Payment::STATUS_PAID => 'Paid',
            Payment::STATUS_REFUNDED => 'Refunded',
            Payment::STATUS_FAILED => 'Failed',
            Payment::STATUS_PENDING => 'Unpaid',
            default => ucfirst($dbStatus),
        };
    }

    /** @return list<string> */
    public static function unpaidDbStatuses(): array
    {
        return [Payment::STATUS_PENDING, Payment::STATUS_FAILED];
    }
}
