<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Controllers\Controller;
use App\Http\Resources\SitePageResource;
use App\Models\ActivityLog;
use App\Models\SitePage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
class AdminSitePageController extends Controller
{
    use LogsActivity;

    public function index(): AnonymousResourceCollection
    {
        $pages = SitePage::query()
            ->whereIn('slug', SitePage::SLUGS)
            ->get()
            ->sortBy(fn (SitePage $page) => array_search($page->slug, SitePage::SLUGS, true))
            ->values();

        return SitePageResource::collection($pages);
    }

    public function show(SitePage $sitePage): SitePageResource|JsonResponse
    {
        if (! in_array($sitePage->slug, SitePage::SLUGS, true)) {
            return response()->json(['message' => 'Page not found.'], 404);
        }

        return new SitePageResource($sitePage);
    }

    public function update(Request $request, SitePage $sitePage): JsonResponse
    {
        if (! in_array($sitePage->slug, SitePage::SLUGS, true)) {
            return response()->json(['message' => 'Page not found.'], 404);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['nullable', 'string', 'max:500000'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'is_published' => ['sometimes', 'boolean'],
        ]);

        $sitePage->fill([
            'title' => $validated['title'],
            'body' => $validated['body'] ?? null,
            'meta_title' => $validated['meta_title'] ?? null,
            'meta_description' => $validated['meta_description'] ?? null,
            'is_published' => array_key_exists('is_published', $validated)
                ? (bool) $validated['is_published']
                : $sitePage->is_published,
        ]);
        $sitePage->save();

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_SETTINGS,
            ActivityLog::ACTION_UPDATED,
            "Updated site page: {$sitePage->title}",
            $request,
            ['slug' => $sitePage->slug],
            SitePage::class,
            $sitePage->id,
        );

        return response()->json([
            'message' => 'Page saved.',
            'data' => new SitePageResource($sitePage),
        ]);
    }
}
