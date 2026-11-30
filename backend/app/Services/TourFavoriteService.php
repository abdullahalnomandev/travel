<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;

class TourFavoriteService
{
    public function removeTourForUser(?User $user, int $tourId): void
    {
        if (! $user) {
            return;
        }

        $user->favoriteTours()->detach($tourId);
    }

    public function removeTourAfterOrder(Order $order): void
    {
        if (! $order->user_id || ! $order->tour_id) {
            return;
        }

        $order->loadMissing('user');
        $this->removeTourForUser($order->user, $order->tour_id);
    }
}
