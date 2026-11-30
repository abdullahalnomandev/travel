<?php

namespace App\Support;

class BlogImageStorage
{
    public static function store(?string $image, ?string $existingPath = null): ?string
    {
        return TourImageStorage::storeInFolder($image, 'blogs', $existingPath);
    }

    public static function url(?string $path): ?string
    {
        return TourImageStorage::url($path);
    }

    public static function delete(?string $path): void
    {
        TourImageStorage::delete($path);
    }
}
