<?php

namespace App\Support;

use App\Models\Tour;
use Illuminate\Database\Eloquent\Builder;

final class BokunTransferCategorySupport
{
    public const KEY = 'TRANSFERS_AND_GROUND_TRANSPORT';

    /**
     * @param  Builder<Tour>  $query
     * @return Builder<Tour>
     */
    public static function scopeTransfersOnly(Builder $query): Builder
    {
        return $query->where(function (Builder $builder) {
            $builder
                ->where('category', 'Transfers')
                ->orWhereHas('categoryRecord', function (Builder $categoryQuery) {
                    $categoryQuery->where('bokun_key', self::KEY);
                })
                ->orWhereJsonContains('bokun_activity_categories', self::KEY);
        });
    }

    /**
     * @param  Builder<Tour>  $query
     * @return Builder<Tour>
     */
    public static function scopeExcludeTransfers(Builder $query): Builder
    {
        return $query->whereNot(function (Builder $transfer) {
            self::scopeTransfersOnly($transfer);
        });
    }

    public static function tourIsTransfer(Tour $tour): bool
    {
        if (strcasecmp((string) $tour->category, 'Transfers') === 0) {
            return true;
        }

        $keys = $tour->bokun_activity_categories ?? [];
        if (is_array($keys)) {
            foreach ($keys as $key) {
                $normalized = is_string($key)
                    ? strtoupper(str_replace([' ', '-'], '_', $key))
                    : null;
                if ($normalized === self::KEY) {
                    return true;
                }
            }
        }

        $record = $tour->relationLoaded('categoryRecord')
            ? $tour->categoryRecord
            : $tour->categoryRecord()->first();

        return $record && (string) $record->bokun_key === self::KEY;
    }

    public static function activityHasTransferCategory(array $activity): bool
    {
        foreach (self::categoryEntries($activity) as $entry) {
            if (self::entryKey($entry) === self::KEY) {
                return true;
            }
        }

        $productCategory = strtoupper(str_replace([' ', '-'], '_', (string) ($activity['productCategory'] ?? $activity['product_category'] ?? '')));

        return $productCategory === 'TRANSPORT';
    }

    /**
     * @return list<string>
     */
    public static function collectCategoryKeys(array $activity): array
    {
        $keys = [];

        foreach (self::categoryEntries($activity) as $entry) {
            $key = self::entryKey($entry);
            if ($key !== null && $key !== '') {
                $keys[] = $key;
            }
        }

        return array_values(array_unique($keys));
    }

    /**
     * @return list<mixed>
     */
    public static function categoryEntries(array $activity): array
    {
        $entries = [];

        foreach ([$activity['activityCategories'] ?? [], $activity['categories'] ?? []] as $group) {
            if (! is_array($group)) {
                continue;
            }

            foreach ($group as $entry) {
                $entries[] = $entry;
            }
        }

        return $entries;
    }

    public static function entryKey(mixed $entry): ?string
    {
        if (is_string($entry) && $entry !== '') {
            return strtoupper(str_replace([' ', '-'], '_', $entry));
        }

        if (! is_array($entry)) {
            return null;
        }

        $key = $entry['id'] ?? $entry['code'] ?? $entry['key'] ?? null;

        return is_string($key) && $key !== ''
            ? strtoupper(str_replace([' ', '-'], '_', $key))
            : null;
    }
}
