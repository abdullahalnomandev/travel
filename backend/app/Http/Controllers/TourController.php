<?php

namespace App\Http\Controllers;

use App\Support\Pagination;
use App\Http\Resources\TourResource;
use App\Models\Tour;
use App\Models\TourOption;
use App\Services\Bokun\BokunAvailabilityService;
use App\Services\Bokun\BokunBookingService;
use App\Services\Bokun\BokunException;
use App\Support\TourSearchSupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class TourController extends Controller
{
    public function facets(): JsonResponse
    {
        $data = TourSearchSupport::facets();
        $data['top_rated'] = TourResource::collection($data['top_rated'])->resolve()['data'] ?? [];

        return response()->json([
            'data' => $data,
        ]);
    }

public function index(Request $request): AnonymousResourceCollection{
        $query = TourSearchSupport::baseQuery();
        TourSearchSupport::applyFilters($query, $request);
        TourSearchSupport::applySort($query, $request);

        if (! $request->filled('search') && ! $request->filled('sort')) {
            $query->latest();
        }

        $tours = $query->paginate(Pagination::perPage($request, 12));

        return TourResource::collection($tours);
}

    public function featured(Request $request): JsonResponse
    {
        $tours = Tour::query()
            ->with([
                'options' => fn ($query) => $query->where('is_active', true)->orderBy('id'),
                'images' => fn ($query) => $query->orderBy('sort_order')->orderBy('id'),
            ])
            ->published()
            ->where('is_featured', true)
            ->orderByDesc('avg_rating')
            ->limit($request->integer('limit', 6))
            ->get();

        if ($tours->isEmpty()) {
            $tours = Tour::query()
                ->with([
                    'options' => fn ($query) => $query->where('is_active', true)->orderBy('id'),
                    'images' => fn ($query) => $query->orderBy('sort_order')->orderBy('id'),
                ])
                ->published()
                ->orderByDesc('avg_rating')
                ->limit($request->integer('limit', 6))
                ->get();
        }

        return response()->json([
            'data' => TourResource::collection($tours),
        ]);
    }

    public function topRated(Request $request): JsonResponse
    {
        $tours = Tour::query()
            ->with([
                'options' => fn ($query) => $query->where('is_active', true)->orderBy('id'),
                'images' => fn ($query) => $query->orderBy('sort_order')->orderBy('id'),
            ])
            ->published()
            ->orderByDesc('avg_rating')
            ->orderByDesc('reviews_count')
            ->limit($request->integer('limit', 6))
            ->get();

        return response()->json([
            'data' => TourResource::collection($tours),
        ]);
    }

    public function show(Tour $tour): TourResource|JsonResponse
    {
        if (! $tour->isPublished()) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        $tour->load(['activeOptions' => fn ($query) => $query->orderBy('id')]);
        $tour->load(['images' => fn ($query) => $query->orderBy('sort_order')->orderBy('id')]);
        $tour->load(['activeAvailabilities' => fn ($query) => $query->orderBy('date')]);

        return new TourResource($tour);
    }

    public function checkoutQuestions(Request $request, Tour $tour, BokunBookingService $bokun): JsonResponse
    {
        if (! $tour->isPublished()) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        if (! $tour->isFromBokun()) {
            return response()->json(['data' => [
                'extra_contact' => [],
                'booking' => [],
                'pickup' => [],
                'dropoff' => [],
                'passengers' => [],
            ]]);
        }

        $validated = $request->validate([
            'tour_option_id' => ['required', 'integer', 'exists:tour_options,id'],
            'tour_date' => ['required', 'date', 'after_or_equal:today'],
            'tour_time' => ['nullable', 'string', 'max:20'],
            'adults' => ['nullable', 'integer', 'min:0', 'max:50'],
            'children' => ['nullable', 'integer', 'min:0', 'max:50'],
            'passengers' => ['nullable', 'array', 'max:20'],
            'passengers.*.id' => ['required'],
            'passengers.*.quantity' => ['required', 'integer', 'min:0', 'max:50'],
            'bokun_start_time_id' => ['nullable', 'integer'],
            'bokun_pickup_place_id' => ['nullable', 'integer'],
            'bokun_dropoff_place_id' => ['nullable', 'integer'],
        ]);

        $option = TourOption::query()
            ->where('tour_id', $tour->id)
            ->where('is_active', true)
            ->findOrFail($validated['tour_option_id']);

        try {
            $questions = $bokun->questionsForCheckout($tour, $option, $validated);
        } catch (BokunException $e) {
            $status = match (true) {
                $e->status === 429 => 429,
                $e->status >= 500 => 502,
                default => 422,
            };

            return response()->json(['message' => $e->getMessage()], $status);
        }

        return response()->json(['data' => $questions]);
    }

    public function availability(Request $request, Tour $tour, BokunAvailabilityService $availability): JsonResponse
    {
        if (! $tour->isPublished()) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        $validated = $request->validate([
            'start' => ['nullable', 'date'],
            'end' => ['nullable', 'date', 'after_or_equal:start'],
        ]);

        $tour->load(['activeAvailabilities' => fn ($query) => $query->orderBy('date')]);

        $start = $validated['start'] ?? null;
        $end = $validated['end'] ?? null;

        try {
            $data = $availability->forTour(
                $tour,
                $start,
                $end,
                persistCatalogToDb: false,
            );
        } catch (BokunException $e) {
            return response()->json(['message' => $e->getMessage()], $e->status >= 400 ? $e->status : 422);
        }

        return response()->json([
            'data' => $data,
        ]);
    }
}
