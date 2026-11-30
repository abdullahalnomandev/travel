<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use App\Models\SupportMessage;
use App\Models\Tour;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class AdminInsightsService
{
    public function dashboard(): array
    {
        $now = now();
        $currentMonthStart = $now->copy()->startOfMonth();
        $previousMonthStart = $now->copy()->subMonth()->startOfMonth();
        $previousMonthEnd = $now->copy()->subMonth()->endOfMonth();

        $totalRevenue = $this->paidRevenue();
        $currentRevenue = $this->paidRevenueBetween($currentMonthStart, $now);
        $previousRevenue = $this->paidRevenueBetween($previousMonthStart, $previousMonthEnd);

        $totalBookings = $this->adminOrders()->count();
        $currentBookings = $this->adminOrders()->where('created_at', '>=', $currentMonthStart)->count();
        $previousBookings = $this->adminOrders()
            ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
            ->count();

        $newCustomers = User::query()
            ->where('role', 'user')
            ->where('created_at', '>=', $currentMonthStart)
            ->count();
        $previousCustomers = User::query()
            ->where('role', 'user')
            ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
            ->count();

        $activeTours = $this->adminTours()->where('is_active', true)->count();
        $currentActiveTours = $this->adminTours()
            ->where('is_active', true)
            ->where('created_at', '<=', $now)
            ->count();
        $previousActiveTours = $this->adminTours()
            ->where('is_active', true)
            ->where('created_at', '<=', $previousMonthEnd)
            ->count();

        // $pendingBookings = $this->adminOrders()->where('status', Order::STATUS_DRAFT)->count();
        // $currentPending = $this->adminOrders()
        //     ->where('status', Order::STATUS_PENDING)
        //     ->where('created_at', '>=', $currentMonthStart)
        //     ->count();
        // $previousPending = $this->adminOrders()
        //     ->where('status', Order::STATUS_PENDING)
        //     ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
        //     ->count();

        // $openMessages = SupportMessage::query()
        //     ->where('status', SupportMessage::STATUS_OPEN)
        //     ->count();
        // $currentOpenMessages = SupportMessage::query()
        //     ->where('status', SupportMessage::STATUS_OPEN)
        //     ->where('created_at', '>=', $currentMonthStart)
        //     ->count();
        // $previousOpenMessages = SupportMessage::query()
        //     ->where('status', SupportMessage::STATUS_OPEN)
        //     ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
        //     ->count();

        return [
            'stats' => [
                $this->stat('Total Revenue', $totalRevenue, $currentRevenue, $previousRevenue, true),
                $this->stat('Total Bookings', $totalBookings, $currentBookings, $previousBookings, false),
                $this->stat('New Customers', $newCustomers, $newCustomers, $previousCustomers, false),
                $this->stat('Active Tours', $activeTours, $currentActiveTours, $previousActiveTours, false),
                // $this->stat('Pending Bookings', $pendingBookings, $currentPending, $previousPending, false),
                // $this->stat('Revenue This Month', $currentRevenue, $currentRevenue, $previousRevenue, true),
                // $this->stat('Open Messages', $openMessages, $currentOpenMessages, $previousOpenMessages, false),
            ],
            'recentBookings' => $this->recentBookings(),
            'topTours' => $this->topTours(4),
        ];
    }

    public function analytics(): array
    {
        $now = now();
        $currentMonthStart = $now->copy()->startOfMonth();
        $previousMonthStart = $now->copy()->subMonth()->startOfMonth();
        $previousMonthEnd = $now->copy()->subMonth()->endOfMonth();

        $totalRevenue = $this->paidRevenue();
        $currentRevenue = $this->paidRevenueBetween($currentMonthStart, $now);
        $previousRevenue = $this->paidRevenueBetween($previousMonthStart, $previousMonthEnd);

        $totalOrders = $this->adminOrders()->count();
        $currentOrders = $this->adminOrders()->where('created_at', '>=', $currentMonthStart)->count();
        $previousOrders = $this->adminOrders()
            ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
            ->count();

        $activeUsers = User::query()->where('role', 'user')->count();
        $currentUsers = User::query()
            ->where('role', 'user')
            ->where('created_at', '>=', $currentMonthStart)
            ->count();
        $previousUsers = User::query()
            ->where('role', 'user')
            ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
            ->count();

        return [
            'stats' => [
                $this->stat('Total Revenue', $totalRevenue, $currentRevenue, $previousRevenue, true),
                $this->stat('Total Orders', $totalOrders, $currentOrders, $previousOrders, false),
                $this->stat('Total Bookings', $totalOrders, $currentOrders, $previousOrders, false),
                $this->stat('Active Users', $activeUsers, $currentUsers, $previousUsers, false),
            ],
            'revenueByMonth' => $this->revenueByMonth(6),
            'bookingsByStatus' => $this->bookingsByStatus(),
            'userGrowth' => $this->userGrowth(6),
            'topDestinations' => $this->topDestinations(5),
        ];
    }

    private function adminOrders(): Builder
    {
        return Order::query()->forAdminDashboard();
    }

    private function adminTours(): Builder
    {
        return Tour::query()->adminOwned();
    }

    private function adminPayments(): Builder
    {
        return Payment::query()->forAdminDashboard();
    }

    private function stat(string $label, float|int $value, float|int $current, float|int $previous, bool $isCurrency): array
    {
        $change = $this->percentChange($current, $previous);

        return [
            'label' => $label,
            'value' => $isCurrency ? round((float) $value, 2) : (int) $value,
            'change' => $change['change'],
            'trend' => $change['trend'],
            'isCurrency' => $isCurrency,
        ];
    }

    private function percentChange(float|int $current, float|int $previous): array
    {
        $current = (float) $current;
        $previous = (float) $previous;

        if ($previous == 0.0) {
            if ($current == 0.0) {
                return ['change' => '0%', 'trend' => 'up'];
            }

            return ['change' => '+100%', 'trend' => 'up'];
        }

        $pct = (($current - $previous) / $previous) * 100;
        $trend = $pct >= 0 ? 'up' : 'down';
        $sign = $pct >= 0 ? '+' : '';

        return [
            'change' => $sign.round($pct, 1).'%',
            'trend' => $trend,
        ];
    }

    private function paidRevenue(): float
    {
        return round(
            $this->adminPayments()->where('status', Payment::STATUS_PAID)->sum('amount') / 100,
            2
        );
    }

    private function paidRevenueBetween(Carbon $from, Carbon $to): float
    {
        return round(
            $this->adminPayments()
                ->where('status', Payment::STATUS_PAID)
                ->whereBetween('paid_at', [$from, $to])
                ->sum('amount') / 100,
            2
        );
    }

    private function recentBookings(): array
    {
        return $this->adminOrders()
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->order_number,
                'customer' => $order->customer_name,
                'tour' => $order->tour_title,
                'date' => $order->tour_date?->format('M j, Y') ?? $order->created_at?->format('M j, Y'),
                'guests' => $order->guest_count,
                'amount' => round($order->total_amount / 100, 2),
                'currency' => $order->currency,
                'status' => $this->bookingStatus($order),
            ])
            ->all();
    }

    private function topTours(int $limit): array
    {
        $rows = $this->adminOrders()
            ->select('tour_id', 'tour_title', DB::raw('COUNT(*) as bookings'))
            ->groupBy('tour_id', 'tour_title')
            ->orderByDesc('bookings')
            ->limit($limit)
            ->get();

        $tourIds = $rows->pluck('tour_id')->filter()->unique();
        $ratings = $this->adminTours()
            ->whereIn('id', $tourIds)
            ->pluck('avg_rating', 'id');

        return $rows->map(function ($row) use ($ratings) {
            $rating = $row->tour_id ? ($ratings[$row->tour_id] ?? 0) : 0;

            return [
                'name' => $row->tour_title,
                'bookings' => (int) $row->bookings,
                'rating' => round((float) $rating, 1),
            ];
        })->all();
    }

    private function revenueByMonth(int $months): array
    {
        return collect($this->monthRanges($months))
            ->map(function (array $month) {
                $payments = $this->adminPayments()
                    ->where('status', Payment::STATUS_PAID)
                    ->whereBetween('paid_at', [$month['start'], $month['end']]);

                return [
                    'month' => $month['label'],
                    'revenue' => (int) round((clone $payments)->sum('amount') / 100),
                    'orders' => (clone $payments)->count(),
                ];
            })
            ->all();
    }

    private function bookingsByStatus(): array
    {
        $statuses = [
            'Draft' => $this->adminOrders()->where('status', Order::STATUS_DRAFT)->count(),
            'Active' => $this->adminOrders()->where('status', Order::STATUS_ACTIVE)->count(),
            'Complete' => $this->adminOrders()->whereIn('status', [Order::STATUS_COMPLETE, Order::STATUS_REFUNDED])->count(),
            'Canceled' => $this->adminOrders()->where('status', Order::STATUS_CANCELED)->count(),
        ];

        return collect($statuses)
            ->map(fn (int $count, string $status) => ['status' => $status, 'count' => $count])
            ->values()
            ->all();
    }

    private function userGrowth(int $months): array
    {
        return collect($this->monthRanges($months))
            ->map(function (array $month) {
                $users = User::query()
                    ->where('role', 'user')
                    ->where('created_at', '<=', $month['end'])
                    ->count();

                return [
                    'month' => $month['label'],
                    'users' => $users,
                ];
            })
            ->all();
    }

    private function topDestinations(int $limit): array
    {
        return $this->adminOrders()
            ->select('tour_location as name', DB::raw('COUNT(*) as value'))
            ->whereNotNull('tour_location')
            ->where('tour_location', '!=', '')
            ->groupBy('tour_location')
            ->orderByDesc('value')
            ->limit($limit)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->name,
                'value' => (int) $row->value,
            ])
            ->all();
    }

    /**
     * Paid revenue per month for a calendar year (dashboard chart).
     *
     * @return list<array{month: string, revenue: float}>
     */
    public function revenueStatisticsForYear(int $year): array
    {
        $year = max(2020, min($year, (int) now()->format('Y') + 1));
        $monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $points = [];

        foreach ($monthLabels as $index => $label) {
            $month = $index + 1;
            $start = Carbon::create($year, $month, 1)->startOfMonth();
            $end = $start->copy()->endOfMonth();

            $points[] = [
                'month' => $label,
                'revenue' => $this->paidRevenueBetween($start, $end),
            ];
        }

        return $points;
    }

    /**
     * New customer registrations per month for a calendar year (dashboard chart).
     *
     * @return list<array{month: string, users: int}>
     */
    public function userStatisticsForYear(int $year): array
    {
        $year = max(2020, min($year, (int) now()->format('Y') + 1));
        $monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $points = [];

        foreach ($monthLabels as $index => $label) {
            $month = $index + 1;
            $start = Carbon::create($year, $month, 1)->startOfMonth();
            $end = $start->copy()->endOfMonth();

            $users = User::query()
                ->where('role', 'user')
                ->whereBetween('created_at', [$start, $end])
                ->count();

            $points[] = [
                'month' => $label,
                'users' => $users,
            ];
        }

        return $points;
    }

    /** @return list<array{label: string, start: Carbon, end: Carbon}> */
    private function monthRanges(int $count): array
    {
        $ranges = [];

        for ($i = $count - 1; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $ranges[] = [
                'label' => $date->format('M'),
                'start' => $date->copy()->startOfMonth(),
                'end' => $date->copy()->endOfMonth(),
            ];
        }

        return $ranges;
    }

    private function bookingStatus(Order $order): string
    {
        if ($order->status === Order::STATUS_ACTIVE && $order->fulfilled_at) {
            return 'Completed';
        }

        return $order->admin_status_label;
    }
}
