<?php

namespace App\Http\Controllers;


use App\Http\Resources\UserNotificationResource;
use App\Support\Pagination;
use App\Models\UserNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class NotificationController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $notifications = UserNotification::query()
            ->where('user_id', $request->user()->id)
            ->when($request->string('filter')->toString() === 'unread', fn ($query) => $query->whereNull('read_at'))
            ->when($request->filled('category') && $request->string('category')->toString() !== 'all', function ($query) use ($request) {
                $query->where('category', $request->string('category')->toString());
            })
            ->latest()
            ->paginate(Pagination::perPage($request));

        return UserNotificationResource::collection($notifications);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $count = UserNotification::query()
            ->where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->count();

        return response()->json(['data' => ['count' => $count]]);
    }

    public function markRead(Request $request, UserNotification $notification): JsonResponse
    {
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Notification not found.'], 404);
        }

        $notification->markAsRead();

        return response()->json([
            'message' => 'Notification marked as read.',
            'data' => new UserNotificationResource($notification->fresh()),
        ]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        UserNotification::query()
            ->where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(['message' => 'All notifications marked as read.']);
    }
}
