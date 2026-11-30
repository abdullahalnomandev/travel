<?php

namespace App\Support;

use App\Models\Order;
use Illuminate\Database\Eloquent\Builder;

final class OrderProductKind
{
    public const ALL = 'all';

    public const TRAVEL = 'travel';

    public const TOUR = 'tour';

    public static function isValidFilter(?string $kind): bool
    {
        return in_array($kind, [self::ALL, self::TRAVEL, self::TOUR], true);
    }

    public static function forOrder(Order $order): string
    {
        return self::orderMatchesTravel($order) ? self::TRAVEL : self::TOUR;
    }

    public static function orderMatchesTravel(Order $order): bool
    {
        if ($order->bokun_pickup_place_id || $order->bokun_dropoff_place_id) {
            return true;
        }

        $order->loadMissing('tour');
        $category = strtolower((string) ($order->tour?->category ?? ''));

        return str_contains($category, 'transfer') || str_contains($category, 'transport');
    }

    /**
     * @param  Builder<Order>  $query
     */
    public static function apply(Builder $query, string $kind): void
    {
        if ($kind === self::ALL) {
            return;
        }

        if ($kind === self::TRAVEL) {
            self::applyTravel($query);

            return;
        }

        if ($kind === self::TOUR) {
            self::applyTour($query);
        }
    }

    /**
     * @param  Builder<Order>  $query
     */
    private static function applyTravel(Builder $query): void
    {
        $query->where(function (Builder $builder) {
            $builder
                ->whereNotNull('bokun_pickup_place_id')
                ->orWhereNotNull('bokun_dropoff_place_id')
                ->orWhereHas('tour', function (Builder $tourQuery) {
                    $tourQuery->where(function (Builder $categoryQuery) {
                        $categoryQuery
                            ->whereRaw('LOWER(category) LIKE ?', ['%transfer%'])
                            ->orWhereRaw('LOWER(category) LIKE ?', ['%transport%']);
                    });
                });
        });
    }

    /**
     * @param  Builder<Order>  $query
     */
    private static function applyTour(Builder $query): void
    {
        $query->where(function (Builder $builder) {
            $builder
                ->whereNull('bokun_pickup_place_id')
                ->whereNull('bokun_dropoff_place_id')
                ->where(function (Builder $tourScope) {
                    $tourScope
                        ->whereDoesntHave('tour')
                        ->orWhereHas('tour', function (Builder $tourQuery) {
                            $tourQuery->where(function (Builder $categoryQuery) {
                                $categoryQuery
                                    ->whereNull('category')
                                    ->orWhere(function (Builder $nonTransfer) {
                                        $nonTransfer
                                            ->whereRaw('LOWER(category) NOT LIKE ?', ['%transfer%'])
                                            ->whereRaw('LOWER(category) NOT LIKE ?', ['%transport%']);
                                    });
                            });
                        });
                });
        });
    }
}
