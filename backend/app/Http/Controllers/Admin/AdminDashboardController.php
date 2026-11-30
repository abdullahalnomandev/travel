<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AdminInsightsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    public function __construct(private readonly AdminInsightsService $insights) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->insights->dashboard(),
        ]);
    }

    public function userStatistics(Request $request): JsonResponse
    {
        $year = (int) $request->query('year', now()->year);

        return response()->json([
            'data' => $this->insights->userStatisticsForYear($year),
        ]);
    }

    public function revenueStatistics(Request $request): JsonResponse
    {
        $year = (int) $request->query('year', now()->year);

        return response()->json([
            'data' => $this->insights->revenueStatisticsForYear($year),
        ]);
    }
}
