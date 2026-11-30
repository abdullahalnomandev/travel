<?php

namespace App\Http\Controllers;

use App\Http\Resources\TourResource;
use App\Models\Tour;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TourFavoriteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tours = $request->user()
            ->favoriteTours()
            ->with(['options' => fn ($query) => $query->where('is_active', true)->orderBy('id')])
            ->published()
            ->orderByDesc('tour_favorites.created_at')
            ->get();

        return response()->json([
            'data' => TourResource::collection($tours),
        ]);
    }

    public function store(Request $request, Tour $tour): JsonResponse
    {
        if (! $tour->isPublished()) {
            return response()->json(['message' => 'Tour not found.'], 404);
        }

        $request->user()->favoriteTours()->syncWithoutDetaching([$tour->id]);

        return response()->json([
            'message' => 'Tour added to favorites.',
        ], 201);
    }

    public function destroy(Request $request, Tour $tour): JsonResponse
    {
        $request->user()->favoriteTours()->detach($tour->id);

        return response()->json([
            'message' => 'Tour removed from favorites.',
        ]);
    }
}
