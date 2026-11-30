<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AdminInsightsService;
use Illuminate\Http\JsonResponse;

class AdminAnalyticsController extends Controller
{
    public function __construct(private readonly AdminInsightsService $insights) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->insights->analytics(),
        ]);
    }
}
