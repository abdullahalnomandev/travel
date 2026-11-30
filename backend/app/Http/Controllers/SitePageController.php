<?php

namespace App\Http\Controllers;

use App\Http\Resources\SitePageResource;
use App\Models\SitePage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SitePageController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $pages = SitePage::query()
            ->where('is_published', true)
            ->orderBy('title')
            ->get(['id', 'slug', 'title', 'meta_description', 'updated_at']);

        return SitePageResource::collection($pages);
    }

    public function show(SitePage $sitePage): JsonResponse|SitePageResource
    {
        if (! $sitePage->isPublished()) {
            return response()->json(['message' => 'Page not found.'], 404);
        }

        return new SitePageResource($sitePage);
    }
}
