<?php

namespace App\Support;

class ReviewImageStorage
{
    public const MAX_IMAGES = 5;

    /**
     * Store any new base64 data-URL images in the given list and pass through
     * already-stored paths unchanged. Any previously-stored image that is no
     * longer present in $images is deleted from disk.
     *
     * @param  list<string>  $images
     * @param  list<string>  $existingImages
     * @return list<string>
     */
    public static function sync(array $images, array $existingImages = []): array
    {
        $images = array_slice(array_values($images), 0, self::MAX_IMAGES);

        $stored = array_map(
            fn (string $image) => TourImageStorage::storeInFolder($image, 'review-images'),
            $images
        );

        $stored = array_values(array_filter($stored));

        foreach (array_diff($existingImages, $stored) as $removed) {
            TourImageStorage::delete($removed);
        }

        return $stored;
    }

    /**
     * @param  list<string>|null  $images
     * @return list<string>
     */
    public static function urls(?array $images): array
    {
        return array_map(
            fn (string $path) => TourImageStorage::url($path),
            $images ?? []
        );
    }

    public static function syncSingle(?string $image, ?string $existingPath, string $folder): ?string
    {
        return TourImageStorage::storeInFolder($image, $folder, $existingPath);
    }

    public static function urlPath(?string $path): ?string
    {
        return $path ? TourImageStorage::url($path) : null;
    }
}
