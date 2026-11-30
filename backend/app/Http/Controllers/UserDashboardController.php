<?php

namespace App\Http\Controllers;

use App\Services\UserInsightsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserDashboardController extends Controller
{
    public function __construct(private readonly UserInsightsService $insights) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->insights->dashboard($request->user()),
        ]);
    }
}
