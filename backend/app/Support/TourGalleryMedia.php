<?php

namespace App\Support;

class TourGalleryMedia
{
    public const TYPE_IMAGE = 'image';

    public const TYPE_YOUTUBE = 'youtube';

    /**
     * @return array<string, mixed>
     */
    public static function validationRules(): array
    {
        return [
            'gallery' => ['nullable', 'array'],
            'gallery.*' => ['nullable'],
            'gallery.*.type' => ['nullable', 'string', 'in:image,youtube'],
            'gallery.*.image' => ['nullable', 'string'],
            'gallery.*.youtube_url' => ['nullable', 'string', 'max:500'],
            'gallery.*.alt' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @param  mixed  $item
     * @return array{type: string, image: ?string, youtube_url: ?string, alt: ?string, id: ?int}
     */
    public static function normalizeItem(mixed $item): ?array
    {
        if ($item === null || $item === '') {
            return null;
        }

        if (is_string($item)) {
            return [
                'type' => self::TYPE_IMAGE,
                'image' => $item,
                'youtube_url' => null,
                'alt' => null,
                'id' => null,
            ];
        }

        if (! is_array($item)) {
            return null;
        }

        $type = isset($item['type']) && is_string($item['type'])
            ? strtolower(trim($item['type']))
            : self::TYPE_IMAGE;

        $id = isset($item['id']) && is_numeric($item['id']) ? (int) $item['id'] : null;
        $alt = isset($item['alt']) && is_string($item['alt']) ? trim($item['alt']) : null;

        if ($type === self::TYPE_YOUTUBE) {
            $url = isset($item['youtube_url']) && is_string($item['youtube_url'])
                ? trim($item['youtube_url'])
                : (isset($item['youtubeUrl']) && is_string($item['youtubeUrl']) ? trim($item['youtubeUrl']) : '');

            if ($url === '' || ! TourYoutubeUrls::isValidYoutubeUrl($url)) {
                return null;
            }

            return [
                'type' => self::TYPE_YOUTUBE,
                'image' => null,
                'youtube_url' => $url,
                'alt' => $alt,
                'id' => $id,
            ];
        }

        $image = isset($item['image']) && is_string($item['image']) ? trim($item['image']) : '';

        if ($image === '') {
            return null;
        }

        return [
            'type' => self::TYPE_IMAGE,
            'image' => $image,
            'youtube_url' => null,
            'alt' => $alt,
            'id' => $id,
        ];
    }

    /**
     * @param  list<mixed>  $gallery
     * @return list<array{type: string, image: ?string, youtube_url: ?string, alt: ?string, id: ?int}>
     */
    public static function normalizeGallery(array $gallery): array
    {
        $out = [];

        foreach ($gallery as $item) {
            $normalized = self::normalizeItem($item);
            if ($normalized !== null) {
                $out[] = $normalized;
            }
        }

        return $out;
    }

    /**
     * @param  list<array<string, mixed>>  $galleryRows
     * @return list<string>
     */
    public static function youtubeUrlsFromGalleryRows(array $galleryRows): array
    {
        $urls = [];

        foreach ($galleryRows as $row) {
            $type = is_string($row['media_type'] ?? null) ? $row['media_type'] : self::TYPE_IMAGE;
            if ($type !== self::TYPE_YOUTUBE) {
                continue;
            }
            $url = is_string($row['youtube_url'] ?? null) ? trim($row['youtube_url']) : '';
            if ($url !== '' && TourYoutubeUrls::isValidYoutubeUrl($url) && ! in_array($url, $urls, true)) {
                $urls[] = $url;
            }
        }

        return $urls;
    }

    public static function youtubeThumbnailUrl(string $youtubeUrl): ?string
    {
        if (! preg_match('/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/i', $youtubeUrl, $m)) {
            return null;
        }

        return 'https://img.youtube.com/vi/'.$m[1].'/hqdefault.jpg';
    }
}
