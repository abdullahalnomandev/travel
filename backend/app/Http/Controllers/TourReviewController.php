<?php

namespace App\Http\Controllers;

use App\Http\Resources\TourReviewResource;
use App\Mail\NewReviewNotificationMail;
use App\Models\Order;
use App\Models\Tour;
use App\Models\TourReview;
use App\Services\EmailNotificationService;
use App\Services\NotificationService;
use App\Support\LowTourReviewAdminNotifier;
use App\Support\Pagination;
use App\Support\ReviewImageStorage;
use App\Support\TourReviewSync;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Mail;

class TourReviewController extends Controller
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly EmailNotificationService $emailNotification,
    ) {}

    public function index(Request $request, Tour $tour): AnonymousResourceCollection|JsonResponse
    {
        if (! $tour->is_active) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        $reviews = TourReview::query()
            ->where('tour_id', $tour->id)
            ->where('status', TourReview::STATUS_PUBLISHED)
            ->latest()
            ->paginate(Pagination::perPage($request));

        $published = TourReview::query()
            ->where('tour_id', $tour->id)
            ->where('status', TourReview::STATUS_PUBLISHED);

        $avgRating = round((float) $published->avg('rating'), 2);
        $total = (int) $published->count();

        return TourReviewResource::collection($reviews)->additional([
            'summary' => [
                'avg_rating' => $avgRating,
                'reviews_count' => $total,
            ],
        ]);
    }

    public function eligibility(Request $request, Tour $tour): JsonResponse
    {
        if (! $tour->is_active) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        $user = $request->user();

        if (! $user) {
            return response()->json([
                'can_review' => false,
                'has_reviewed' => false,
                'reason' => 'login_required',
            ]);
        }

        $existingReview = TourReview::query()
            ->where('tour_id', $tour->id)
            ->where('user_id', $user->id)
            ->first();

        $hasReviewed = (bool) $existingReview;

        $completedOrder = Order::query()
            ->where('tour_id', $tour->id)
            ->forUser($user)
            ->where('status', Order::STATUS_COMPLETE)
            ->latest('tour_date')
            ->first();

        $reason = null;
        $pendingOrder = null;

        if (! $completedOrder && ! $hasReviewed) {
            $pendingOrder = Order::query()
                ->whereIn('status', [Order::STATUS_PAID, Order::STATUS_PENDING])
                ->where('tour_id', $tour->id)
                ->where(function ($query) use ($user) {
                    $query->where('user_id', $user->id)
                        ->orWhere('customer_email', $user->email);
                })
                ->latest('tour_date')
                ->first();

            $reason = $pendingOrder ? 'tour_not_completed' : 'purchase_required';
        } elseif ($hasReviewed) {
            $reason = 'already_reviewed';
        }

        return response()->json([
            'can_review' => (bool) $completedOrder && ! $hasReviewed,
            'can_edit_review' => $hasReviewed,
            'has_reviewed' => $hasReviewed,
            'order_id' => $completedOrder?->id,
            'tour_date' => ($completedOrder ?? $pendingOrder)?->tour_date?->toDateString(),
            'my_review' => $existingReview ? (new TourReviewResource($existingReview))->resolve() : null,
            'reason' => $reason,
        ]);
    }

    public function store(Request $request, Tour $tour): TourReviewResource|JsonResponse
    {
        if (! $tour->is_active) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'You must be logged in to leave a review.'], 401);
        }

        $existing = TourReview::query()
            ->where('tour_id', $tour->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existing) {
            return response()->json(['message' => 'You have already reviewed this tour.'], 422);
        }

        $completedOrder = Order::query()
            ->where('tour_id', $tour->id)
            ->forUser($user)
            ->where('status', Order::STATUS_COMPLETE)
            ->latest('tour_date')
            ->first();

        if (! $completedOrder) {
            return response()->json([
                'message' => 'You can only review tours after your booking date has passed.',
            ], 403);
        }

        $validated = $this->validateReviewPayload($request);
        $images = ReviewImageStorage::sync($validated['images'] ?? []);

        $review = TourReview::query()->create([
            'tour_id' => $tour->id,
            'user_id' => $user->id,
            'order_id' => $completedOrder->id,
            'customer_name' => $user->name,
            'customer_email' => $user->email,
            'country' => $validated['country'] ?? null,
            'rating' => $validated['rating'],
            'scores' => $validated['scores'] ?? null,
            'comment' => $validated['comment'],
            'images' => $images,
            'status' => TourReview::STATUS_PUBLISHED,
        ]);

        TourReviewSync::syncTour($tour->fresh());

        $this->notifications->reviewCreated($review->load('tour'));

        app(LowTourReviewAdminNotifier::class)->notifyIfNeeded($review->fresh(['tour']));

        // Send new review notification to vendor
        $vendor = $tour->vendor;
        if ($vendor) {
            $tour->load('reviews');
            $avgRating = round((float) $tour->reviews()->where('status', TourReview::STATUS_PUBLISHED)->avg('rating'), 2);
            $totalReviews = $tour->reviews()->where('status', TourReview::STATUS_PUBLISHED)->count();

            if ($this->emailNotification->shouldSendNewReviewNotificationEmail($vendor)) {
                Mail::to($vendor->email)->send(new NewReviewNotificationMail($review, $vendor, $avgRating, $totalReviews));
            }
        }

        return (new TourReviewResource($review))
            ->additional(['message' => 'Thank you! Your review has been published.']);
    }

    public function update(Request $request, Tour $tour): TourReviewResource|JsonResponse
    {
        if (! $tour->is_active) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'You must be logged in to update your review.'], 401);
        }

        $review = TourReview::query()
            ->where('tour_id', $tour->id)
            ->where('user_id', $user->id)
            ->first();

        if (! $review) {
            return response()->json(['message' => 'Review not found.'], 404);
        }

        $validated = $this->validateReviewPayload($request);
        $images = ReviewImageStorage::sync($validated['images'] ?? [], $review->images ?? []);

        $review->update([
            'country' => $validated['country'] ?? null,
            'rating' => $validated['rating'],
            'scores' => $validated['scores'] ?? null,
            'comment' => $validated['comment'],
            'images' => $images,
            'customer_name' => $user->name,
            'status' => TourReview::STATUS_PUBLISHED,
        ]);

        TourReviewSync::syncTour($tour->fresh());

        return (new TourReviewResource($review->fresh()))
            ->additional(['message' => 'Your review has been updated.']);
    }

    private function validateReviewPayload(Request $request): array
    {
        return $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:10', 'max:2000'],
            'country' => ['nullable', 'string', 'max:100'],
            'scores' => ['nullable', 'array'],
            'scores.*' => ['integer', 'min:1', 'max:5'],
            'images' => ['nullable', 'array', 'max:'.ReviewImageStorage::MAX_IMAGES],
            'images.*' => ['string'],
        ]);
    }
}
