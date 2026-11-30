<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class VendorLogoStorage
{
    public const FOLDER = 'vendor-logos';

    public static function store(?string $image, ?string $existingPath = null): ?string
    {
        return TourImageStorage::storeInFolder($image, self::FOLDER, $existingPath);
    }

    public static function storeFile(UploadedFile $file, ?string $existingPath = null): string
    {
        if ($existingPath) {
            TourImageStorage::delete($existingPath);
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'png');

        if ($extension === 'jpeg') {
            $extension = 'jpg';
        }

        $filename = self::FOLDER.'/'.Str::uuid().'.'.$extension;
        Storage::disk('public')->put($filename, (string) file_get_contents($file->getRealPath()));

        return $filename;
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
