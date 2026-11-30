<?php

namespace App\Services\Bokun;

class BokunMoney
{
    private const ZERO_DECIMAL = [
        'BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA',
        'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF', 'ISK',
    ];

    public static function toCents(mixed $amount, string $currency): int
    {
        $value = self::readAmount($amount);
        if ($value === null) {
            return 0;
        }

        $code = strtoupper($currency);

        if (in_array($code, self::ZERO_DECIMAL, true)) {
            return (int) round($value);
        }

        return (int) round($value * 100);
    }

    public static function readAmount(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_numeric($value)) {
            $amount = (float) $value;

            return $amount > 0 ? $amount : null;
        }

        if (! is_array($value)) {
            return null;
        }

        foreach (['amount', 'value', 'price', 'fromPrice', 'nextDefaultPrice', 'defaultPrice'] as $key) {
            if (array_key_exists($key, $value)) {
                $nested = self::readAmount($value[$key]);
                if ($nested !== null) {
                    return $nested;
                }
            }
        }

        return null;
    }

    public static function lowestCents(array $values, string $currency): int
    {
        $cents = [];

        foreach ($values as $value) {
            $amount = self::toCents($value, $currency);
            if ($amount > 0) {
                $cents[] = $amount;
            }
        }

        return $cents !== [] ? min($cents) : 0;
    }

    public static function fromCents(int $cents, string $currency): float
    {
        $code = strtoupper($currency);

        if (in_array($code, self::ZERO_DECIMAL, true)) {
            return (float) $cents;
        }

        return round($cents / 100, 2);
    }
}
