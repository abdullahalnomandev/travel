<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use App\Support\TourImageStorage;
use Carbon\Carbon;

class UserInsightsService
{
    public function dashboard(User $user): array
    {
        $orders = Order::query()->forUser($user);
        $today = Carbon::today();

        $totalBookings = (clone $orders)->count();
        $favorites = $user->favoriteTours()->count();
        $totalSpentCents = (clone $orders)->where('status', Order::STATUS_PAID)->sum('total_amount');
        $upcomingTrips = (clone $orders)
            ->where('status', Order::STATUS_PAID)
            ->whereDate('tour_date', '>=', $today)
            ->count();

        $recentBookings = (clone $orders)
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'title' => $order->tour_title,
                'location' => $order->tour_location,
                'image' => TourImageStorage::url($order->tour_image),
                'date' => $order->tour_date?->format('M j, Y') ?? $order->created_at?->format('M j, Y'),
                'amount' => round($order->total_amount / 100, 2),
                'currency' => $order->currency,
                'status' => $order->admin_status_label,
                'has_ticket' => $order->ticket_pdf_path !== null,
            ])
            ->all();

        return [
            'stats' => [
                [
                    'label' => 'Total Bookings',
                    'value' => $totalBookings,
                    'isCurrency' => false,
                ],
                [
                    'label' => 'Favorites',
                    'value' => $favorites,
                    'isCurrency' => false,
                ],
                [
                    'label' => 'Total Spent',
                    'value' => round($totalSpentCents / 100, 2),
                    'isCurrency' => true,
                ],
                [
                    'label' => 'Upcoming Trips',
                    'value' => $upcomingTrips,
                    'isCurrency' => false,
                ],
            ],
            'recent_bookings' => $recentBookings,
        ];
    }
}
