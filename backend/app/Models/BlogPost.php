<?php

namespace App\Models;

use App\Support\BlogPostLocales;
use Illuminate\Database\Eloquent\Model;
use App\Models\BlogPostTranslation;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BlogPost extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'excerpt',
        'meta_title',
        'meta_description',
        'meta_keywords',
        'content',
        'cover_image',
        'og_image',
        'category',
        'author_name',
        'author_id',
        'tags',
        'status',
        'is_featured',
        'read_time_minutes',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'tags' => 'array',
            'meta_keywords' => 'array',
            'is_featured' => 'boolean',
            'read_time_minutes' => 'integer',
            'published_at' => 'datetime',
        ];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(BlogComment::class)->latest();
    }

    public function translations(): HasMany
    {
        return $this->hasMany(BlogPostTranslation::class);
    }

    /**
     * @return array{title: ?string, excerpt: ?string, content: ?string, meta_title: ?string, meta_description: ?string, meta_keywords: array}
     */
    public function localizedContent(?string $locale = null): array
    {
        $locale = BlogPostLocales::normalize($locale);

        $base = [
            'title' => $this->title,
            'excerpt' => $this->excerpt,
            'content' => $this->content,
            'meta_title' => $this->meta_title,
            'meta_description' => $this->meta_description,
            'meta_keywords' => $this->meta_keywords ?? [],
        ];

        if ($locale === BlogPostLocales::PRIMARY) {
            return $base;
        }

        $translation = $this->relationLoaded('translations')
            ? $this->translations->firstWhere('locale', $locale)
            : $this->translations()->where('locale', $locale)->first();

        if (! $translation) {
            return $base;
        }

        return [
            'title' => $translation->title ?: $base['title'],
            'excerpt' => $translation->excerpt ?: $base['excerpt'],
            'content' => $translation->content ?: $base['content'],
            'meta_title' => $translation->meta_title ?: $base['meta_title'],
            'meta_description' => $translation->meta_description ?: $base['meta_description'],
            'meta_keywords' => ! empty($translation->meta_keywords)
                ? $translation->meta_keywords
                : $base['meta_keywords'],
        ];
    }

    public function isPublished(): bool
    {
        return $this->status === 'published';
    }
}
