<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class VendorDocumentStorage
{
    public static function store(UploadedFile $file, int $userId, ?string $existingPath = null): string
    {
        if ($existingPath) {
            self::delete($existingPath);
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $filename = 'vendor-documents/'.$userId.'/'.Str::uuid().'.'.$extension;

        Storage::disk('local')->put($filename, file_get_contents($file->getRealPath()));

        return $filename;
    }

    public static function delete(?string $path): void
    {
        if (! $path) {
            return;
        }

        if (Storage::disk('local')->exists($path)) {
            Storage::disk('local')->delete($path);
        }
    }

    public static function exists(?string $path): bool
    {
        return $path && Storage::disk('local')->exists($path);
    }

    public static function absolutePath(string $path): string
    {
        return Storage::disk('local')->path($path);
    }
}
