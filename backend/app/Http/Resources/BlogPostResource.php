<?php

namespace App\Http\Resources;

use App\Support\BlogImageStorage;
use App\Support\BlogPostLocales;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BlogPostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $locale = BlogPostLocales::normalize($request->query('lang'));
        $localized = $this->resource->localizedContent($locale);

        return [
            'id' => $this->id,
            'title' => $localized['title'],
            'slug' => $this->slug,
            'excerpt' => $localized['excerpt'],
            'meta_title' => $localized['meta_title'],
            'meta_description' => $localized['meta_description'],
            'meta_keywords' => $localized['meta_keywords'] ?? [],
            'content' => $localized['content'],
            'image' => BlogImageStorage::url($this->cover_image),
            'cover_image' => BlogImageStorage::url($this->cover_image),
            'og_image' => BlogImageStorage::url($this->og_image ?: $this->cover_image),
            'category' => $this->category,
            'author' => $this->author_name,
            'author_name' => $this->author_name,
            'tags' => $this->tags ?? [],
            'status' => $this->status === 'published' ? 'Published' : 'Draft',
            'is_featured' => (bool) $this->is_featured,
            'read_time' => $this->read_time_minutes.' min read',
            'read_time_minutes' => $this->read_time_minutes,
            'date' => $this->published_at?->toDateString() ?? $this->created_at?->toDateString(),
            'published_at' => $this->published_at?->toIso8601String(),
            'created_at' => $this->created_at?->toDateString(),
            'locale' => $locale,
        ];
    }
}
