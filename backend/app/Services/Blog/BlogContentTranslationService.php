<?php

namespace App\Services\Blog;

use App\Exceptions\BlogTranslationException;
use App\Support\BlogPostLocales;

class BlogContentTranslationService
{
    public function __construct(
        private readonly MyMemoryTranslateClient $translator,
        private readonly HtmlPreservingTranslator $htmlTranslator,
    ) {}

    /**
     * @param  array<string, mixed>  $source  English title, excerpt, content, meta_* fields
     * @return array<string, string>
     */
    public function translateToLocale(array $source, string $targetLocale): array
    {
        if (! BlogPostLocales::isTranslationLocale($targetLocale)) {
            throw new BlogTranslationException(
                'Invalid target language.',
                'translation_invalid_locale'
            );
        }

        $payload = $this->normalizeSource($source);

        if ($this->isSourceEmpty($payload)) {
            throw new BlogTranslationException(
                'Add English title or article content before generating a translation.',
                'translation_empty_source'
            );
        }

        $target = BlogPostLocales::translationTargetCode($targetLocale);
        $sourceLang = BlogPostLocales::PRIMARY;

        $plainKeys = ['title', 'excerpt', 'meta_title', 'meta_description', 'meta_keywords'];
        $plainTexts = array_map(fn (string $key) => $payload[$key], $plainKeys);
        $plainTranslated = $this->translator->translateMany($plainTexts, $target, $sourceLang);

        return [
            'title' => $plainTranslated[0] ?? '',
            'excerpt' => $plainTranslated[1] ?? '',
            'meta_title' => $plainTranslated[2] ?? '',
            'meta_description' => $plainTranslated[3] ?? '',
            'meta_keywords' => $plainTranslated[4] ?? '',
            'content' => $this->htmlTranslator->translateDocument($payload['content'], $target, $sourceLang),
        ];
    }

    /**
     * @param  array<string, mixed>  $source
     * @return array<string, string>
     */
    private function normalizeSource(array $source): array
    {
        $keywords = $source['meta_keywords'] ?? '';
        if (is_array($keywords)) {
            $keywords = implode(', ', array_filter(array_map('strval', $keywords)));
        }

        return [
            'title' => trim((string) ($source['title'] ?? '')),
            'excerpt' => trim((string) ($source['excerpt'] ?? '')),
            'content' => (string) ($source['content'] ?? ''),
            'meta_title' => trim((string) ($source['meta_title'] ?? '')),
            'meta_description' => trim((string) ($source['meta_description'] ?? '')),
            'meta_keywords' => trim((string) $keywords),
        ];
    }

    /**
     * @param  array<string, string>  $payload
     */
    private function isSourceEmpty(array $payload): bool
    {
        foreach (['title', 'excerpt', 'content', 'meta_title', 'meta_description', 'meta_keywords'] as $key) {
            if ($payload[$key] !== '') {
                return false;
            }
        }

        return true;
    }
}
