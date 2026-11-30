<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\BlogTranslationException;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminBlogPostResource;
use App\Models\BlogPost;
use App\Services\Blog\BlogContentTranslationService;
use App\Support\BlogImageStorage;
use App\Support\BlogPostLocales;
use App\Support\BlogPostTranslationSync;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminBlogController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $posts = BlogPost::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function ($builder) use ($search) {
                    $builder->where('title', 'like', "%{$search}%")
                        ->orWhere('author_name', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('category') && $request->string('category')->toString() !== 'All Categories', function ($query) use ($request) {
                $query->where('category', $request->string('category')->toString());
            })
            ->when($request->filled('status') && $request->string('status')->toString() !== 'All Status', function ($query) use ($request) {
                $status = strtolower($request->string('status')->toString()) === 'published' ? 'published' : 'draft';
                $query->where('status', $status);
            })
            ->latest('id')
            ->paginate(Pagination::perPage($request));

        return AdminBlogPostResource::collection($posts);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatedData($request);

        $post = BlogPost::create([
            'title' => $data['title'],
            'slug' => $this->uniqueSlug($data['slug'] ?? $data['title']),
            'excerpt' => $data['excerpt'] ?? null,
            'meta_title' => $data['meta_title'] ?? null,
            'meta_description' => $data['meta_description'] ?? null,
            'meta_keywords' => $data['meta_keywords'] ?? [],
            'content' => $data['content'] ?? null,
            'cover_image' => BlogImageStorage::store($data['image'] ?? $data['cover_image'] ?? null),
            'og_image' => BlogImageStorage::store($data['og_image'] ?? null),
            'category' => $data['category'] ?? null,
            'author_name' => $data['author'] ?? $data['author_name'] ?? $request->user()->name,
            'author_id' => $request->user()->id,
            'tags' => $data['tags'] ?? [],
            'status' => $this->normalizeStatus($data['status'] ?? 'draft'),
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'read_time_minutes' => $data['read_time_minutes'] ?? $this->estimateReadTime($data['content'] ?? ''),
            'published_at' => $this->normalizeStatus($data['status'] ?? 'draft') === 'published' ? now() : null,
        ]);

        BlogPostTranslationSync::sync($post, $request->input('translations'));

        $post->load('translations');

        return response()->json([
            'message' => 'Blog post created successfully.',
            'post' => new AdminBlogPostResource($post),
        ], 201);
    }

    public function show(BlogPost $post): AdminBlogPostResource
    {
        $post->load('translations');

        return new AdminBlogPostResource($post);
    }

    public function update(Request $request, BlogPost $post): JsonResponse
    {
        $data = $this->validatedData($request, $post);

        $status = $this->normalizeStatus($data['status'] ?? $post->status);
        $publishedAt = $post->published_at;

        if ($status === 'published' && ! $publishedAt) {
            $publishedAt = now();
        }

        if ($status === 'draft') {
            $publishedAt = null;
        }

        $post->update([
            'title' => $data['title'] ?? $post->title,
            'slug' => isset($data['slug']) || isset($data['title'])
                ? $this->uniqueSlug($data['slug'] ?? $data['title'] ?? $post->title, $post->id)
                : $post->slug,
            'excerpt' => $data['excerpt'] ?? $post->excerpt,
            'meta_title' => array_key_exists('meta_title', $data) ? $data['meta_title'] : $post->meta_title,
            'meta_description' => array_key_exists('meta_description', $data) ? $data['meta_description'] : $post->meta_description,
            'meta_keywords' => array_key_exists('meta_keywords', $data) ? ($data['meta_keywords'] ?? []) : $post->meta_keywords,
            'content' => $data['content'] ?? $post->content,
            'cover_image' => array_key_exists('image', $data) || array_key_exists('cover_image', $data)
                ? BlogImageStorage::store($data['image'] ?? $data['cover_image'] ?? null, $post->cover_image)
                : $post->cover_image,
            'og_image' => array_key_exists('og_image', $data)
                ? BlogImageStorage::store($data['og_image'] ?? null, $post->og_image)
                : $post->og_image,
            'category' => $data['category'] ?? $post->category,
            'author_name' => $data['author'] ?? $data['author_name'] ?? $post->author_name,
            'tags' => $data['tags'] ?? $post->tags,
            'status' => $status,
            'is_featured' => array_key_exists('is_featured', $data) ? (bool) $data['is_featured'] : $post->is_featured,
            'read_time_minutes' => $data['read_time_minutes'] ?? $this->estimateReadTime($data['content'] ?? $post->content ?? ''),
            'published_at' => $publishedAt,
        ]);

        BlogPostTranslationSync::sync($post, $request->input('translations'));

        $post->load('translations');

        return response()->json([
            'message' => 'Blog post updated successfully.',
            'post' => new AdminBlogPostResource($post),
        ]);
    }

    public function destroy(BlogPost $post): JsonResponse
    {
        BlogImageStorage::delete($post->cover_image);
        $post->delete();

        return response()->json([
            'message' => 'Blog post deleted successfully.',
        ]);
    }

    public function translateContent(Request $request, BlogContentTranslationService $translator): JsonResponse
    {
        $data = $request->validate([
            'target_locale' => ['required', 'string', Rule::in(BlogPostLocales::TRANSLATION_LOCALES)],
            'source' => ['required', 'array'],
            'source.title' => ['nullable', 'string', 'max:255'],
            'source.excerpt' => ['nullable', 'string', 'max:1000'],
            'source.content' => ['nullable', 'string'],
            'source.meta_title' => ['nullable', 'string', 'max:255'],
            'source.meta_description' => ['nullable', 'string', 'max:500'],
            'source.meta_keywords' => ['nullable'],
        ]);

        try {
            $translation = $translator->translateToLocale(
                $data['source'],
                $data['target_locale']
            );
        } catch (BlogTranslationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => $e->errorCode,
            ], 422);
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Translation could not be completed. Please try again.',
                'code' => 'translation_failed',
            ], 422);
        }

        return response()->json([
            'translation' => $translation,
        ]);
    }

    public function toggleStatus(BlogPost $post): JsonResponse
    {
        $nextStatus = $post->status === 'published' ? 'draft' : 'published';

        $post->update([
            'status' => $nextStatus,
            'published_at' => $nextStatus === 'published' ? ($post->published_at ?? now()) : null,
        ]);

        return response()->json([
            'message' => 'Blog post status updated successfully.',
            'post' => new AdminBlogPostResource($post->fresh()),
        ]);
    }

    private function validatedData(Request $request, ?BlogPost $post = null): array
    {
        return $request->validate([
            'title' => [$post ? 'sometimes' : 'required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'excerpt' => ['nullable', 'string', 'max:1000'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'meta_keywords' => ['nullable', 'array'],
            'meta_keywords.*' => ['nullable', 'string', 'max:100'],
            'content' => ['nullable', 'string'],
            'og_image' => ['nullable', 'string'],
            'image' => ['nullable', 'string'],
            'cover_image' => ['nullable', 'string'],
            'category' => ['nullable', 'string', 'max:100'],
            'author' => ['nullable', 'string', 'max:255'],
            'author_name' => ['nullable', 'string', 'max:255'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', Rule::in(['Published', 'Draft', 'published', 'draft'])],
            'is_featured' => ['sometimes', 'boolean'],
            'read_time_minutes' => ['nullable', 'integer', 'min:1', 'max:120'],
            'date' => ['nullable', 'date'],
            'translations' => ['nullable', 'array'],
            'translations.*' => ['nullable', 'array'],
            'translations.*.title' => ['nullable', 'string', 'max:255'],
            'translations.*.excerpt' => ['nullable', 'string', 'max:1000'],
            'translations.*.content' => ['nullable', 'string'],
            'translations.*.meta_title' => ['nullable', 'string', 'max:255'],
            'translations.*.meta_description' => ['nullable', 'string', 'max:500'],
            'translations.*.meta_keywords' => ['nullable', 'array'],
            'translations.*.meta_keywords.*' => ['nullable', 'string', 'max:100'],
        ]);
    }

    private function normalizeStatus(string $status): string
    {
        return strtolower($status) === 'published' ? 'published' : 'draft';
    }

    private function uniqueSlug(string $value, ?int $ignoreId = null): string
    {
        $slug = Str::slug($value) ?: Str::random(8);
        $original = $slug;
        $counter = 1;

        while (
            BlogPost::query()
                ->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))
                ->where('slug', $slug)
                ->exists()
        ) {
            $slug = $original.'-'.$counter;
            $counter++;
        }

        return $slug;
    }

    private function estimateReadTime(string $content): int
    {
        $words = str_word_count(strip_tags($content));

        return max(1, (int) ceil($words / 200));
    }
}
