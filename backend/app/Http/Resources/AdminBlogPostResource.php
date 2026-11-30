<?php

namespace App\Http\Resources;

use App\Support\BlogImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminBlogPostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $translations = [];
        if ($this->relationLoaded('translations')) {
            foreach ($this->translations as $translation) {
                $translations[$translation->locale] = [
                    'title' => $translation->title ?? '',
                    'excerpt' => $translation->excerpt ?? '',
                    'content' => $translation->content ?? '',
                    'meta_title' => $translation->meta_title ?? '',
                    'meta_description' => $translation->meta_description ?? '',
                    'meta_keywords' => $translation->meta_keywords ?? [],
                ];
            }
        }

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'meta_title' => $this->meta_title,
            'meta_description' => $this->meta_description,
            'meta_keywords' => $this->meta_keywords ?? [],
            'content' => $this->content,
            'image' => BlogImageStorage::url($this->cover_image),
            'cover_image' => BlogImageStorage::url($this->cover_image),
            'og_image' => BlogImageStorage::url($this->og_image),
            'category' => $this->category,
            'author' => $this->author_name,
            'author_name' => $this->author_name,
            'tags' => $this->tags ?? [],
            'status' => $this->status === 'published' ? 'Published' : 'Draft',
            'is_featured' => (bool) $this->is_featured,
            'read_time_minutes' => $this->read_time_minutes,
            'date' => $this->published_at?->toDateString() ?? $this->created_at?->toDateString(),
            'published_at' => $this->published_at?->toIso8601String(),
            'created_at' => $this->created_at?->toDateString(),
            'updated_at' => $this->updated_at?->toDateString(),
            'translations' => $translations,
        ];
    }
}
