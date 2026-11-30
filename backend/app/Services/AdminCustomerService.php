<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AdminCustomerService
{
    public function stats(): array
    {
        $users = User::query()->where('role', 'user');

        return [
            'total_customers' => $users->count(),
            'total_users' => $users->count(),
            'total_vendors' => 0,
            'active_customers' => (clone $users)->where('status', 'Active')->count(),
            'new_this_month' => (clone $users)
                ->whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->count(),
        ];
    }

    public function paginate(array $filters = [], int $perPage = 10): LengthAwarePaginator
    {
        $orderStats = $this->orderStatsByUserIdSubquery();

        $query = User::query()
            ->where('role', 'user')
            ->leftJoinSub($orderStats, 'order_stats', 'users.id', '=', 'order_stats.user_id')
            ->select([
                'users.*',
                DB::raw('COALESCE(order_stats.total_bookings, 0) as total_bookings'),
                DB::raw('order_stats.last_order_at as last_order_at'),
            ]);

        if (! empty($filters['search'])) {
            $like = '%'.$filters['search'].'%';
            $query->where(function (Builder $builder) use ($like) {
                $builder->where('users.name', 'like', $like)
                    ->orWhere('users.email', 'like', $like)
                    ->orWhere('users.phone', 'like', $like);
            });
        }

        if (! empty($filters['status']) && $filters['status'] !== 'All Status') {
            $query->where('users.status', $filters['status']);
        }

        $paginator = $query
            ->orderByDesc('users.created_at')
            ->paginate($perPage);

        $userIds = collect($paginator->items())->pluck('id');
        $lastOrders = $this->lastOrdersForUserIds($userIds);

        $paginator->setCollection(
            collect($paginator->items())->map(fn (User $user) => $this->mapUser($user, $lastOrders))
        );

        return $paginator;
    }

    public function findByUser(User $user): ?array
    {
        if ($user->role !== 'user') {
            return null;
        }

        $orderStats = $this->orderStatsByUserIdSubquery();

        $row = User::query()
            ->whereKey($user->id)
            ->leftJoinSub($orderStats, 'order_stats', 'users.id', '=', 'order_stats.user_id')
            ->select([
                'users.*',
                DB::raw('COALESCE(order_stats.total_bookings, 0) as total_bookings'),
                DB::raw('order_stats.last_order_at as last_order_at'),
            ])
            ->first();

        if (! $row) {
            return null;
        }

        $lastOrders = $this->lastOrdersForUserIds(collect([$user->id]));

        return $this->mapUser($row, $lastOrders);
    }

    public function findByEmail(string $email): ?array
    {
        $user = User::query()
            ->where('role', 'user')
            ->where('email', $email)
            ->first();

        if (! $user) {
            return null;
        }

        return $this->findByUser($user);
    }

    private function orderStatsByUserIdSubquery(): Builder
    {
        return Order::query()
            ->forAdminDashboard()
            ->whereNotNull('user_id')
            ->select([
                'user_id',
                DB::raw('COUNT(*) as total_bookings'),
                DB::raw('MAX(created_at) as last_order_at'),
            ])
            ->groupBy('user_id');
    }

    private function lastOrdersForUserIds(Collection $userIds): Collection
    {
        if ($userIds->isEmpty()) {
            return collect();
        }

        return Order::query()
            ->forAdminDashboard()
            ->whereIn('user_id', $userIds->all())
            ->orderByDesc('created_at')
            ->get()
            ->unique('user_id')
            ->keyBy('user_id');
    }

    private function mapUser(User $user, Collection $lastOrders): array
    {
        $lastOrder = $lastOrders->get($user->id);

        return [
            'id' => $user->id,
            'user_id' => $user->id,
            'is_guest' => false,
            'role' => 'user',
            'roleLabel' => 'User',
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'location' => $user->address ?: '—',
            'joined' => $user->created_at?->toDateString(),
            'status' => $user->status ?? 'Active',
            'totalBookings' => (int) ($user->total_bookings ?? 0),
            'lastBooking' => $lastOrder ? [
                'tour' => $lastOrder->tour_title,
                'date' => $lastOrder->tour_date?->format('Y-m-d') ?? $lastOrder->created_at?->format('Y-m-d'),
                'status' => $lastOrder->admin_status_label,
            ] : null,
        ];
    }
}
