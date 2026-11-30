<?php

namespace App\Support;

use App\Models\Tour;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class TourProductDiscount
{
    public const TYPE_PERCENTAGE = 'percentage';

    public const TYPE_FLAT = 'flat';

    public const MAX_PERCENTAGE = 100;

    /**
     * @return array<string, mixed>
     */
    public static function validationRules(): array
    {
        return [
            'discount_type' => ['nullable', 'string', Rule::in([self::TYPE_PERCENTAGE, self::TYPE_FLAT, ''])],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'discountType' => ['nullable', 'string', Rule::in([self::TYPE_PERCENTAGE, self::TYPE_FLAT, ''])],
            'discountValue' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{discount_type: string|null, discount_value: int|null}
     */
    public static function fromRequest(array $data, ?Tour $tour = null): array
    {
        $type = strtolower(trim((string) ($data['discount_type'] ?? $data['discountType'] ?? '')));
        if ($type === '' || ! in_array($type, [self::TYPE_PERCENTAGE, self::TYPE_FLAT], true)) {
            return ['discount_type' => null, 'discount_value' => null];
        }

        $raw = $data['discount_value'] ?? $data['discountValue'] ?? null;
        if ($raw === null || $raw === '') {
            throw ValidationException::withMessages([
                'discount_value' => ['Enter a discount value.'],
            ]);
        }

        if (! is_numeric($raw)) {
            throw ValidationException::withMessages([
                'discount_value' => ['Discount value must be a number.'],
            ]);
        }

        if ($type === self::TYPE_PERCENTAGE) {
            $percent = (int) round((float) $raw);
            if ($percent < 1 || $percent > self::MAX_PERCENTAGE) {
                throw ValidationException::withMessages([
                    'discount_value' => ['Percentage discount must be between 1 and '.self::MAX_PERCENTAGE.'.'],
                ]);
            }

            return ['discount_type' => self::TYPE_PERCENTAGE, 'discount_value' => $percent];
        }

        $cents = (int) round(((float) $raw) * 100);
        if ($cents < 1) {
            throw ValidationException::withMessages([
                'discount_value' => ['Flat discount must be greater than 0.'],
            ]);
        }

        $listCents = self::listPriceCentsFromData($data, $tour);
        if ($listCents > 0 && $cents >= $listCents) {
            throw ValidationException::withMessages([
                'discount_value' => ['Flat discount must be less than the tour from price.'],
            ]);
        }

        return ['discount_type' => self::TYPE_FLAT, 'discount_value' => $cents];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private static function listPriceCentsFromData(array $data, ?Tour $tour): int
    {
        if (isset($data['price']) && is_numeric($data['price'])) {
            return max(0, (int) round(((float) $data['price']) * 100));
        }

        if (isset($data['from_price']) && is_numeric($data['from_price'])) {
            $raw = (float) $data['from_price'];

            return max(0, (int) round($raw >= 1000 ? $raw : $raw * 100));
        }

        return max(0, (int) ($tour?->from_price ?? 0));
    }

    public static function isActive(?Tour $tour): bool
    {
        if (! $tour) {
            return false;
        }

        $type = (string) ($tour->discount_type ?? '');
        $value = (int) ($tour->discount_value ?? 0);

        return in_array($type, [self::TYPE_PERCENTAGE, self::TYPE_FLAT], true) && $value > 0;
    }

    public static function applyToTour(?Tour $tour, int $cents): int
    {
        if ($cents < 1 || ! self::isActive($tour)) {
            return max(0, $cents);
        }

        return self::applyCents($cents, (string) $tour->discount_type, (int) $tour->discount_value);
    }

    public static function amountForSubtotal(?Tour $tour, int $subtotalCents): int
    {
        if ($subtotalCents < 1 || ! self::isActive($tour)) {
            return 0;
        }

        return max(0, $subtotalCents - self::applyToTour($tour, $subtotalCents));
    }

    /**
     * Percentage to apply on a Bókun activity booking so its total matches our product discount.
     */
    public static function bokunDiscountPercentage(?Tour $tour, int $listSubtotalCents): ?float
    {
        if ($listSubtotalCents < 1 || ! self::isActive($tour)) {
            return null;
        }

        if ($tour->discount_type === self::TYPE_PERCENTAGE) {
            $percent = (float) min(self::MAX_PERCENTAGE, (int) $tour->discount_value);

            return $percent > 0 ? $percent : null;
        }

        $discountCents = self::amountForSubtotal($tour, $listSubtotalCents);
        if ($discountCents < 1) {
            return null;
        }

        return round(100 * $discountCents / $listSubtotalCents, 4);
    }

    public static function applyCents(int $cents, string $type, int $value): int
    {
        if ($cents < 1 || $value < 1) {
            return max(0, $cents);
        }

        $discounted = $type === self::TYPE_PERCENTAGE
            ? (int) round($cents * (100 - min(self::MAX_PERCENTAGE, $value)) / 100)
            : $cents - $value;

        return max(0, $discounted);
    }

    /**
     * @return array{type: string, value: float|int, amount: float}|null
     */
    public static function forApi(?Tour $tour, int $originalCents): ?array
    {
        if (! self::isActive($tour) || $originalCents < 1) {
            return null;
        }

        $sale = self::applyToTour($tour, $originalCents);
        if ($sale >= $originalCents) {
            return null;
        }

        $type = (string) $tour->discount_type;
        $stored = (int) $tour->discount_value;

        return [
            'type' => $type,
            'value' => $type === self::TYPE_PERCENTAGE
                ? $stored
                : round($stored / 100, 2),
            'amount' => round(($originalCents - $sale) / 100, 2),
        ];
    }

    /**
     * Admin form: percentage as 1–100, flat as dollars.
     */
    public static function adminValue(?Tour $tour): float|int|null
    {
        if (! self::isActive($tour)) {
            return null;
        }

        $stored = (int) $tour->discount_value;

        return $tour->discount_type === self::TYPE_PERCENTAGE
            ? $stored
            : round($stored / 100, 2);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public static function applyToAvailability(Tour $tour, array $payload): array
    {
        if (! self::isActive($tour) || ! isset($payload['slots']) || ! is_array($payload['slots'])) {
            return $payload;
        }

        foreach ($payload['slots'] as $index => $slot) {
            if (! is_array($slot)) {
                continue;
            }

            $payload['slots'][$index] = self::applyToSlot($tour, $slot);
        }

        return $payload;
    }

    /**
     * @param  array<string, mixed>  $slot
     * @return array<string, mixed>
     */
    private static function applyToSlot(Tour $tour, array $slot): array
    {
        $prices = $slot['prices'] ?? null;
        if (! is_array($prices)) {
            return $slot;
        }

        foreach ($prices as $rateId => $row) {
            if (! is_array($row)) {
                continue;
            }

            $slot['prices'][$rateId] = self::applyToPriceRow($tour, $row);
        }

        return $slot;
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private static function applyToPriceRow(Tour $tour, array $row): array
    {
        foreach (['adult_cents', 'child_cents'] as $key) {
            if (isset($row[$key])) {
                $row[$key] = self::applyToTour($tour, (int) $row[$key]);
            }
        }

        if (isset($row['adult_cents'])) {
            $row['adult'] = round(((int) $row['adult_cents']) / 100, 2);
        }

        if (isset($row['child_cents'])) {
            $row['child'] = round(((int) $row['child_cents']) / 100, 2);
        }

        foreach (['by_id', 'categories'] as $groupKey) {
            if (! isset($row[$groupKey]) || ! is_array($row[$groupKey])) {
                continue;
            }

            foreach ($row[$groupKey] as $id => $category) {
                if (! is_array($category) || ! isset($category['price_cents'])) {
                    continue;
                }

                $cents = self::applyToTour($tour, (int) $category['price_cents']);
                $row[$groupKey][$id]['price_cents'] = $cents;
                $row[$groupKey][$id]['price'] = round($cents / 100, 2);
            }
        }

        return $row;
    }
}
