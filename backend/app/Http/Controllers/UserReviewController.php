<?php

namespace App\Http\Controllers;

use App\Http\Resources\TourReviewResource;
use App\Models\Order;
use App\Models\TourReview;
use App\Support\Pagination;
use App\Support\TourImageStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserReviewController extends Controller
{
    /**
     * Completed bookings that don't have a review yet.
     */
    public function pending(Request $request): JsonResponse
    {
        $user = $request->user();

        $orders = Order::query()
            ->forUser($user)
            ->where('status', Order::STATUS_COMPLETE)
            ->whereDoesntHave('review')
            ->orderByDesc('tour_date')
            ->paginate(Pagination::perPage($request));

        return response()->json([
            'data' => $orders->getCollection()->map(fn (Order $order) => [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'tour_id' => $order->tour_id,
                'tour_slug' => $order->tour_slug,
                'tour_title' => $order->tour_title,
                'tour_image' => TourImageStorage::url($order->tour_image),
                'tour_date' => $order->tour_date?->toDateString(),
                'completed_at' => $order->completed_at?->toDateString(),
            ]),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
            ],
        ]);
    }

    /**
     * Reviews the user has already submitted.
     */
    public function mine(Request $request): JsonResponse
    {
        $user = $request->user();

        $reviews = TourReview::query()
            ->where('user_id', $user->id)
            ->with('tour:id,title,slug,image')
            ->latest()
            ->paginate(Pagination::perPage($request));

        return response()->json([
            'data' => TourReviewResource::collection($reviews->getCollection())->map(function (TourReviewResource $resource, int $index) use ($reviews) {
                $review = $reviews->getCollection()[$index];

                return array_merge($resource->resolve(), [
                    'tour' => $review->tour ? [
                        'id' => $review->tour->id,
                        'title' => $review->tour->title,
                        'slug' => $review->tour->slug,
                        'image' => TourImageStorage::url($review->tour->image),
                    ] : null,
                ]);
            }),
            'meta' => [
                'current_page' => $reviews->currentPage(),
                'last_page' => $reviews->lastPage(),
                'per_page' => $reviews->perPage(),
                'total' => $reviews->total(),
            ],
        ]);
    }
}
