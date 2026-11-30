<?php

namespace App\Http\Controllers\Admin;


use App\Http\Controllers\Controller;
use App\Support\Pagination;
use App\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminActivityLogController extends Controller
{
    public function __construct(private readonly ActivityLogService $activityLogs) {}

    public function index(Request $request): JsonResponse
    {
        $paginator = $this->activityLogs->paginate([
            'search' => trim($request->string('search')->toString()),
            'actor' => $request->string('actor')->toString(),
            'action' => $request->string('action')->toString(),
            'module' => $request->string('module')->toString(),
            'date_from' => $request->string('date_from')->toString(),
            'date_to' => $request->string('date_to')->toString(),
        ], Pagination::perPage($request));

        return response()->json([
            'data' => collect($paginator->items())->map(fn ($log) => $this->activityLogs->format($log)),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'actors' => $this->activityLogs->actorOptions(),
            ],
        ]);
    }
}
