<?php

namespace App\Services\Blog;

use App\Exceptions\BlogTranslationException;
use Illuminate\Support\Facades\Http;

/**
 * Free machine translation via MyMemory (no billing account required).
 *
 * @see https://mymemory.translated.net/doc/spec.php
 */
class MyMemoryTranslateClient
{
    private const MAX_CHARS_PER_REQUEST = 480;

    /**
     * @var array<string, string>
     */
    private array $requestCache = [];

    public function translate(string $text, string $target, string $source = 'en'): string
    {
        $text = (string) $text;
        if (trim($text) === '') {
            return '';
        }

        $chunks = $this->chunkText($text);
        $translated = [];

        foreach ($chunks as $chunk) {
            $translated[] = $this->requestChunk($chunk, $source, $target);
        }

        return implode('', $translated);
    }

    /**
     * @param  list<string>  $texts
     * @return list<string>
     */
    public function translateMany(array $texts, string $target, string $source = 'en'): array
    {
        return array_map(
            fn (string $text) => $this->translate($text, $target, $source),
            $texts
        );
    }

    private function requestChunk(string $text, string $source, string $target): string
    {
        $cacheKey = $source.'|'.$target.'|'.$text;
        if (array_key_exists($cacheKey, $this->requestCache)) {
            return $this->requestCache[$cacheKey];
        }

        $query = [
            'q' => $text,
            'langpair' => $source.'|'.$target,
        ];

        $contact = config('services.blog_translation.mymemory_contact');
        if (is_string($contact) && trim($contact) !== '') {
            $query['de'] = trim($contact);
        }

        $response = Http::timeout(45)
            ->acceptJson()
            ->get('https://api.mymemory.translated.net/get', $query);

        if (! $response->successful()) {
            if ($response->status() === 429) {
                throw new BlogTranslationException(
                    'Daily free translation limit reached.',
                    'translation_quota_exceeded'
                );
            }

            throw new BlogTranslationException(
                'The translation service is temporarily unavailable.',
                'translation_service_unavailable'
            );
        }

        $payload = $response->json();
        if (! is_array($payload)) {
            throw new BlogTranslationException(
                'Translation returned an unexpected response.',
                'translation_service_unavailable'
            );
        }

        if (($payload['quotaFinished'] ?? false) === true) {
            throw new BlogTranslationException(
                'Daily free translation limit reached.',
                'translation_quota_exceeded'
            );
        }

        $responseStatus = (int) ($payload['responseStatus'] ?? 200);
        if ($responseStatus !== 200) {
            $details = strtolower((string) ($payload['responseDetails'] ?? ''));
            if (
                str_contains($details, 'quota')
                || str_contains($details, 'limit')
                || str_contains($details, 'many requests')
            ) {
                throw new BlogTranslationException(
                    'Daily free translation limit reached.',
                    'translation_quota_exceeded'
                );
            }

            $message = is_string($payload['responseDetails'] ?? null)
                ? (string) $payload['responseDetails']
                : 'Translation failed.';

            throw new BlogTranslationException($message, 'translation_service_unavailable');
        }

        $translated = $payload['responseData']['translatedText'] ?? '';
        if (! is_string($translated) || trim($translated) === '') {
            throw new BlogTranslationException(
                'Translation returned empty text.',
                'translation_empty_response'
            );
        }

        $translated = html_entity_decode($translated, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $this->requestCache[$cacheKey] = $translated;

        return $translated;
    }

    /**
     * @return list<string>
     */
    private function chunkText(string $text): array
    {
        if (mb_strlen($text) <= self::MAX_CHARS_PER_REQUEST) {
            return [$text];
        }

        $chunks = [];
        $remaining = $text;

        while (mb_strlen($remaining) > self::MAX_CHARS_PER_REQUEST) {
            $piece = mb_substr($remaining, 0, self::MAX_CHARS_PER_REQUEST);
            $breakAt = max(
                mb_strrpos($piece, '. ') ?: 0,
                mb_strrpos($piece, ' ') ?: 0
            );

            if ($breakAt <= 0) {
                $breakAt = self::MAX_CHARS_PER_REQUEST;
            }

            $chunks[] = mb_substr($remaining, 0, $breakAt);
            $remaining = mb_substr($remaining, $breakAt);
        }

        if (trim($remaining) !== '') {
            $chunks[] = $remaining;
        }

        return $chunks !== [] ? $chunks : [$text];
    }
}
