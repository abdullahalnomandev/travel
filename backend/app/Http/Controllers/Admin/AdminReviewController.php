<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminTourReviewResource;
use App\Models\Tour;
use App\Models\TourReview;
use App\Support\AdminManagedTourReview;
use App\Support\Pagination;
use App\Support\TourReviewSync;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminReviewController extends Controller
{
    public function stats(): JsonResponse
    {
        $reviews = TourReview::query();
        $total = (clone $reviews)->count();

        return response()->json([
            'data' => [
                'total' => $total,
                'average_rating' => round((float) ((clone $reviews)->avg('rating') ?? 0), 1),
                'hidden' => (clone $reviews)->whereNot('status', TourReview::STATUS_PUBLISHED)->count(),
                'flagged' => (clone $reviews)->where('is_flagged', true)->count(),
                'distribution' => collect([5, 4, 3, 2, 1])->map(fn (int $star) => [
                    'star' => $star,
                    'count' => (clone $reviews)->where('rating', $star)->count(),
                ])->all(),
            ],
        ]);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $reviews = TourReview::query()
            ->with('tour:id,title')
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function ($builder) use ($search) {
                    $builder->where('customer_name', 'like', "%{$search}%")
                        ->orWhere('customer_email', 'like', "%{$search}%")
                        ->orWhere('comment', 'like', "%{$search}%")
                        ->orWhereHas('tour', fn ($tourQuery) => $tourQuery->where('title', 'like', "%{$search}%"));
                });
            })
            ->when($request->filled('status') && $request->string('status')->toString() !== 'All Status', function ($query) use ($request) {
                $filter = $request->string('status')->toString();
                if (strcasecmp($filter, 'Published') === 0 || strcasecmp($filter, 'Visible') === 0) {
                    $query->where('status', TourReview::STATUS_PUBLISHED);
                } elseif (strcasecmp($filter, 'Hidden') === 0) {
                    $query->whereNot('status', TourReview::STATUS_PUBLISHED);
                } else {
                    $query->where('status', strtolower($filter));
                }
            })
            ->when($request->filled('rating') && $request->string('rating')->toString() !== 'All Ratings', function ($query) use ($request) {
                $stars = (int) str_replace(' Stars', '', $request->string('rating')->toString());
                $query->where('rating', $stars);
            })
            ->latest()
            ->paginate(Pagination::perPage($request));

        return AdminTourReviewResource::collection($reviews);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = AdminManagedTourReview::validate($request, true);
        $draft = new TourReview;
        $validated = AdminManagedTourReview::applyImages($validated, $draft);
        $payload = AdminManagedTourReview::normalizePayload($validated, true);

        $review = TourReview::query()->create($payload);
        TourReviewSync::syncTour($review->tour);

        return response()->json([
            'message' => 'Review created successfully.',
            'review' => new AdminTourReviewResource($review->fresh()->load('tour:id,title')),
        ], 201);
    }

    public function update(Request $request, TourReview $review): JsonResponse
    {
        $validated = AdminManagedTourReview::validate($request, false);
        $validated = AdminManagedTourReview::applyImages($validated, $review);
        $payload = AdminManagedTourReview::normalizePayload($validated, false);

        $previousTourId = $review->tour_id;
        $review->update($payload);

        TourReviewSync::syncTour($review->tour);
        if ($previousTourId !== $review->tour_id) {
            TourReviewSync::syncTour(Tour::query()->find($previousTourId));
        }

        return response()->json([
            'message' => 'Review updated successfully.',
            'review' => new AdminTourReviewResource($review->fresh()->load('tour:id,title')),
        ]);
    }

    public function respond(Request $request, TourReview $review): JsonResponse
    {
        $validated = $request->validate([
            'response' => ['required', 'string', 'max:5000'],
        ]);

        $review->update([
            'vendor_response' => $validated['response'],
            'vendor_responded_at' => now(),
        ]);

        return response()->json([
            'message' => 'Response saved.',
            'review' => new AdminTourReviewResource($review->fresh()->load('tour:id,title')),
        ]);
    }

    public function deleteResponse(TourReview $review): JsonResponse
    {
        $review->update([
            'vendor_response' => null,
            'vendor_responded_at' => null,
        ]);

        return response()->json([
            'message' => 'Response removed.',
            'review' => new AdminTourReviewResource($review->fresh()->load('tour:id,title')),
        ]);
    }

    public function destroy(TourReview $review): JsonResponse
    {
        $tour = $review->tour;
        $review->delete();
        TourReviewSync::syncTour($tour);

        return response()->json([
            'message' => 'Review deleted successfully.',
        ]);
    }
}
