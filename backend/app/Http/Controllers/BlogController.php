<?php

namespace App\Http\Controllers;

use App\Support\Pagination;
use App\Http\Resources\BlogPostResource;
use App\Models\BlogPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BlogController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $posts = BlogPost::query()
            ->with('translations')
            ->where('status', 'published')
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function ($builder) use ($search) {
                    $builder->where('title', 'like', "%{$search}%")
                        ->orWhere('excerpt', 'like', "%{$search}%")
                        ->orWhere('author_name', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('category') && $request->string('category')->toString() !== 'All Categories', function ($query) use ($request) {
                $query->where('category', $request->string('category')->toString());
            })
            ->when($request->filled('tag'), function ($query) use ($request) {
                $tag = $request->string('tag')->toString();
                $query->whereJsonContains('tags', $tag);
            })
            ->when($request->boolean('featured'), fn ($query) => $query->where('is_featured', true))
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->paginate(Pagination::perPage($request, 12));

        return BlogPostResource::collection($posts);
    }

    public function featured(): JsonResponse
    {
        $post = BlogPost::query()
            ->with('translations')
            ->where('status', 'published')
            ->where('is_featured', true)
            ->orderByDesc('published_at')
            ->first();

        if (! $post) {
            $post = BlogPost::query()
                ->with('translations')
                ->where('status', 'published')
                ->orderByDesc('published_at')
                ->first();
        }

        return response()->json([
            'data' => $post ? new BlogPostResource($post) : null,
        ]);
    }

    public function recent(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->integer('limit', 3), 1), 12);

        $posts = BlogPost::query()
            ->with('translations')
            ->where('status', 'published')
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();

        return response()->json([
            'data' => BlogPostResource::collection($posts),
        ]);
    }

    public function categories(): JsonResponse
    {
        $categories = BlogPost::query()
            ->where('status', 'published')
            ->whereNotNull('category')
            ->selectRaw('category, COUNT(*) as count')
            ->groupBy('category')
            ->orderBy('category')
            ->get()
            ->map(fn ($row) => [
                'name' => $row->category,
                'count' => (int) $row->count,
            ]);

        return response()->json(['data' => $categories]);
    }

    public function show(string $slug): BlogPostResource|JsonResponse
    {
        $post = BlogPost::query()
            ->with('translations')
            ->where('slug', $slug)
            ->where('status', 'published')
            ->first();

        if (! $post) {
            return response()->json(['message' => 'Blog post not found.'], 404);
        }

        return (new BlogPostResource($post))->additional(['meta' => ['route' => 'blog.show']]);
    }

    public function related(string $slug): JsonResponse
    {
        $post = BlogPost::query()->where('slug', $slug)->first();

        $related = BlogPost::query()
            ->with('translations')
            ->where('status', 'published')
            ->when($post, fn ($query) => $query->where('id', '!=', $post->id))
            ->when($post?->category, fn ($query) => $query->where('category', $post->category))
            ->orderByDesc('published_at')
            ->limit(3)
            ->get();

        return response()->json([
            'data' => BlogPostResource::collection($related),
        ]);
    }
}
