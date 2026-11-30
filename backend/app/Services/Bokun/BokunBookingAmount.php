<?php

namespace App\Services\Bokun;

/**
 * Reads payable / unpaid totals from Bókun checkout and booking payloads.
 *
 * Customer-facing order totals on our site stay independent; this is only for
 * reserve/confirm calls to Bókun.
 */
class BokunBookingAmount
{
    public static function bookingCurrency(array $payload): ?string
    {
        $booking = $payload['booking'] ?? $payload;
        $code = strtoupper(trim((string) ($booking['currency'] ?? '')));

        return $code !== '' ? $code : null;
    }

    /**
     * Unpaid amount due on a reserved booking (minor units / cents).
     */
    public static function unpaidCents(array $payload, string $currency): ?int
    {
        $currency = strtoupper($currency);
        $booking = $payload['booking'] ?? $payload;

        $candidates = [];

        foreach (
            [
                'totalUnpaid',
                'unpaidAmount',
                'amountDue',
                'totalDue',
                'customerPayable',
                'customerPayableAmount',
                'totalPrice',
            ] as $key
        ) {
            if (array_key_exists($key, $booking)) {
                $candidates[] = $booking[$key];
            }
        }

        foreach (['customerInvoice', 'invoice', 'sellerInvoice'] as $invoiceKey) {
            $invoice = $booking[$invoiceKey] ?? null;
            if (! is_array($invoice)) {
                continue;
            }
            foreach (['totalDue', 'unpaidAmount', 'total', 'amount', 'customerPayable'] as $key) {
                if (array_key_exists($key, $invoice)) {
                    $candidates[] = $invoice[$key];
                }
            }
        }

        foreach (['totalDue', 'amountDue', 'totalUnpaid'] as $key) {
            if (array_key_exists($key, $payload)) {
                $candidates[] = $payload[$key];
            }
        }

        $activityTotal = self::sumActivityBookings($booking['activityBookings'] ?? null, $currency);
        if ($activityTotal > 0) {
            $candidates[] = $activityTotal;
        }

        foreach ($candidates as $candidate) {
            $cents = is_int($candidate)
                ? $candidate
                : BokunMoney::toCents($candidate, $currency);
            if ($cents > 0) {
                return $cents;
            }
        }

        return null;
    }

    private static function sumActivityBookings(mixed $rows, string $currency): int
    {
        if (! is_array($rows)) {
            return 0;
        }

        $sum = 0;
        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }
            foreach (['totalPrice', 'price', 'total', 'amount'] as $key) {
                if (! array_key_exists($key, $row)) {
                    continue;
                }
                $sum += BokunMoney::toCents($row[$key], $currency);
                break;
            }
        }

        return $sum;
    }
}
