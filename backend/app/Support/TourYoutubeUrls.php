<?php

namespace App\Support;

class TourYoutubeUrls
{
    /**
     * @return array<string, mixed>
     */
    public static function validationRules(): array
    {
        return [
            'youtube_urls' => ['nullable', 'array', 'max:20'],
            'youtube_urls.*' => ['nullable', 'string', 'max:500'],
            'video_url' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @param  list<string>|null  $urls
     * @return list<string>
     */
    public static function normalize(?array $urls, ?string $legacyVideoUrl = null): array
    {
        $candidates = [];

        if (is_array($urls)) {
            foreach ($urls as $url) {
                if (! is_string($url)) {
                    continue;
                }
                $trimmed = trim($url);
                if ($trimmed !== '') {
                    $candidates[] = $trimmed;
                }
            }
        }

        if ($candidates === [] && is_string($legacyVideoUrl) && trim($legacyVideoUrl) !== '') {
            $candidates[] = trim($legacyVideoUrl);
        }

        $unique = [];
        foreach ($candidates as $url) {
            if (! in_array($url, $unique, true)) {
                $unique[] = $url;
            }
        }

        return array_values(array_filter($unique, [self::class, 'isValidYoutubeUrl']));
    }

    /**
     * @param  list<string>|null  $stored
     * @return list<string>
     */
    public static function forApi(?array $stored, ?string $legacyVideoUrl = null): array
    {
        $urls = self::normalize($stored, null);

        if ($urls === [] && is_string($legacyVideoUrl) && trim($legacyVideoUrl) !== '') {
            $legacy = trim($legacyVideoUrl);

            return self::isValidYoutubeUrl($legacy) ? [$legacy] : [];
        }

        return $urls;
    }

    public static function isValidYoutubeUrl(string $url): bool
    {
        return self::extractVideoId($url) !== null;
    }

    /**
     * Extract a YouTube video id from common watch / embed / Shorts / youtu.be URLs.
     */
    public static function extractVideoId(string $url): ?string
    {
        $url = trim($url);
        if ($url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return null;
        }

        $parts = parse_url($url);
        if (! is_array($parts) || empty($parts['host'])) {
            return null;
        }

        $host = strtolower(preg_replace('/^m\./', 'www.', (string) $parts['host']));

        if ($host === 'youtu.be' || str_ends_with($host, '.youtu.be')) {
            $path = trim((string) ($parts['path'] ?? ''), '/');
            $id = explode('/', $path)[0] ?? '';

            return self::isPlausibleVideoId($id) ? $id : null;
        }

        if (! str_contains($host, 'youtube.com')) {
            return null;
        }

        parse_str((string) ($parts['query'] ?? ''), $query);
        if (! empty($query['v']) && is_string($query['v']) && self::isPlausibleVideoId($query['v'])) {
            return $query['v'];
        }

        $segments = array_values(array_filter(explode('/', trim((string) ($parts['path'] ?? ''), '/'))));
        if (count($segments) >= 2 && in_array($segments[0], ['embed', 'shorts', 'live'], true)) {
            $id = $segments[1];

            return self::isPlausibleVideoId($id) ? $id : null;
        }

        if (count($segments) >= 2 && $segments[0] === 'watch') {
            return null;
        }

        if (($segments[0] ?? '') === 'watch' && ! empty($query['v']) && is_string($query['v'])) {
            return self::isPlausibleVideoId($query['v']) ? $query['v'] : null;
        }

        return null;
    }

    private static function isPlausibleVideoId(string $id): bool
    {
        return (bool) preg_match('/^[\w-]{6,}$/', $id);
    }
}
