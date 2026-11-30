<?php

namespace App\Support;

use App\Models\BlogPost;
use App\Models\BlogPostTranslation;

class BlogPostTranslationSync
{
    /**
     * @param  array<string, array<string, mixed>>|null  $translations
     */
    public static function sync(BlogPost $post, ?array $translations): void
    {
        if ($translations === null) {
            return;
        }

        foreach ($translations as $locale => $fields) {
            $locale = strtolower((string) $locale);

            if ($locale === BlogPostLocales::PRIMARY || ! BlogPostLocales::isTranslationLocale($locale)) {
                continue;
            }

            if (! is_array($fields)) {
                continue;
            }

            $payload = self::normalizeFields($fields);

            if (self::isEmpty($payload)) {
                BlogPostTranslation::query()
                    ->where('blog_post_id', $post->id)
                    ->where('locale', $locale)
                    ->delete();

                continue;
            }

            BlogPostTranslation::query()->updateOrCreate(
                [
                    'blog_post_id' => $post->id,
                    'locale' => $locale,
                ],
                $payload
            );
        }
    }

    /**
     * @param  array<string, mixed>  $fields
     * @return array<string, mixed>
     */
    private static function normalizeFields(array $fields): array
    {
        $metaKeywords = $fields['meta_keywords'] ?? [];
        if (is_string($metaKeywords)) {
            $metaKeywords = array_values(array_filter(array_map('trim', explode(',', $metaKeywords))));
        }
        if (! is_array($metaKeywords)) {
            $metaKeywords = [];
        }

        return [
            'title' => self::nullableString($fields['title'] ?? null),
            'excerpt' => self::nullableString($fields['excerpt'] ?? null),
            'content' => isset($fields['content']) ? (string) $fields['content'] : null,
            'meta_title' => self::nullableString($fields['meta_title'] ?? null),
            'meta_description' => self::nullableString($fields['meta_description'] ?? null),
            'meta_keywords' => $metaKeywords,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private static function isEmpty(array $payload): bool
    {
        foreach ([
            $payload['title'],
            $payload['excerpt'],
            $payload['content'],
            $payload['meta_title'],
            $payload['meta_description'],
        ] as $value) {
            if ($value !== null && trim((string) $value) !== '') {
                return false;
            }
        }

        $keywords = $payload['meta_keywords'] ?? [];

        return ! (is_array($keywords) && count(array_filter($keywords)) > 0);
    }

    private static function nullableString(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = trim((string) $value);

        return $trimmed === '' ? null : $trimmed;
    }
}
