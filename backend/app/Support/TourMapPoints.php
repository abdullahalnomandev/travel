<?php

namespace App\Support;

use App\Models\Tour;

/**
 * Normalises the pins a vendor drops on the itinerary map.
 *
 * Point images arrive as data URLs from the form and are written to storage the
 * same way tour images are, so an unchanged pin keeps its existing file instead
 * of storing a duplicate.
 */
class TourMapPoints
{
    public const MAX_POINTS = 50;

    /**
     * Validation rules for the incoming payload.
     *
     * @return array<string, mixed>
     */
    public static function rules(): array
    {
        return [
            'map_points' => ['nullable', 'array', 'max:'.self::MAX_POINTS],
            'map_points.*.lat' => ['required', 'numeric', 'between:-90,90'],
            'map_points.*.lng' => ['required', 'numeric', 'between:-180,180'],
            'map_points.*.title' => ['nullable', 'string', 'max:255'],
            'map_points.*.description' => ['nullable', 'string', 'max:5000'],
            'map_points.*.image' => ['nullable', 'string'],
        ];
    }

    /**
     * @return list<array{lat: float, lng: float, title: string, description: string, image: ?string}>
     */
    public static function normalize(?array $points, ?Tour $tour = null): array
    {
        if (! is_array($points)) {
            return $tour?->map_points ?? [];
        }

        $existingImages = collect($tour?->map_points ?? [])
            ->pluck('image')
            ->filter()
            ->all();

        $keptImages = [];

        $normalized = collect($points)
            ->filter(fn ($point) => is_array($point) && is_numeric($point['lat'] ?? null) && is_numeric($point['lng'] ?? null))
            ->take(self::MAX_POINTS)
            ->map(function ($point) use (&$keptImages) {
                $image = TourImageStorage::storeInFolder($point['image'] ?? null, 'tour-map-points');

                if ($image) {
                    $keptImages[] = $image;
                }

                return [
                    'lat' => round((float) $point['lat'], 7),
                    'lng' => round((float) $point['lng'], 7),
                    'title' => trim((string) ($point['title'] ?? '')),
                    'description' => trim((string) ($point['description'] ?? '')),
                    'image' => $image,
                ];
            })
            ->values()
            ->all();

        // Clean up files belonging to pins that were removed or re-imaged.
        foreach (array_diff($existingImages, $keptImages) as $orphan) {
            TourImageStorage::delete($orphan);
        }

        return $normalized;
    }

    /**
     * Shape returned to the dashboards and the public tour page, with the image
     * turned into a URL and a 1-based number matching the itinerary steps.
     *
     * @return list<array<string, mixed>>
     */
    public static function present(?array $points): array
    {
        return collect($points ?? [])
            ->filter(fn ($point) => is_array($point))
            ->values()
            ->map(fn ($point, $index) => [
                'number' => $index + 1,
                'lat' => (float) ($point['lat'] ?? 0),
                'lng' => (float) ($point['lng'] ?? 0),
                'title' => (string) ($point['title'] ?? ''),
                'description' => (string) ($point['description'] ?? ''),
                'image' => TourImageStorage::url($point['image'] ?? null),
            ])
            ->all();
    }
}
