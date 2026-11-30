<?php

namespace App\Support;

use App\Models\Order;

final class OrderDashboardStatus
{
    public static function labelToDb(string $status): string
    {
        $normalized = strtolower(trim(str_replace('_', ' ', $status)));

        return match ($normalized) {
            'draft' => Order::STATUS_DRAFT,
            'active' => Order::STATUS_ACTIVE,
            'complete', 'completed' => Order::STATUS_COMPLETE,
            'canceled', 'cancelled' => Order::STATUS_CANCELED,
            // Legacy
            'confirmed', 'paid' => Order::STATUS_ACTIVE,
            'pending' => Order::STATUS_DRAFT,
            'failed' => Order::STATUS_DRAFT,
            'refund requested', 'refund_requested' => Order::STATUS_ACTIVE,
            'refunded' => Order::STATUS_COMPLETE,
            default => Order::normalizeStatus($status),
        };
    }

    /** @return list<string> */
    public static function filterLabels(): array
    {
        return [
            'All orders',
            'Draft',
            'Active',
            'Complete',
            'Canceled',
        ];
    }

    /** @return list<string> */
    public static function editableLabels(): array
    {
        return [
            'Draft',
            'Active',
            'Complete',
            'Canceled',
        ];
    }

    /**
     * DB values that should match an admin filter for the given canonical status.
     *
     * @return list<string>
     */
    public static function dbValuesForFilter(string $canonicalStatus): array
    {
        return match ($canonicalStatus) {
            Order::STATUS_ACTIVE => [
                Order::STATUS_ACTIVE,
                Order::STATUS_REFUND_REQUESTED,
            ],
            Order::STATUS_COMPLETE => [
                Order::STATUS_COMPLETE,
                Order::STATUS_REFUNDED,
            ],
            default => [$canonicalStatus],
        };
    }
}
