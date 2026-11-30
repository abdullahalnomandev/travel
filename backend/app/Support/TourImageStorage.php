<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class TourImageStorage
{
    public static function store(?string $image, ?string $existingPath = null): ?string
    {
        return self::storeInFolder($image, 'tours', $existingPath);
    }

    public static function storeInFolder(?string $image, string $folder, ?string $existingPath = null): ?string
    {
        if ($image === null || $image === '') {
            if ($existingPath) {
                self::delete($existingPath);
            }

            return null;
        }

        if (! self::isDataUrl($image)) {
            return self::normalizeStoredPath($image) ?? $existingPath ?? $image;
        }

        if ($existingPath) {
            self::delete($existingPath);
        }

        if (! preg_match('/^data:image\/(\w+);base64,(.+)$/s', $image, $matches)) {
            return $existingPath;
        }

        $extension = strtolower($matches[1]);
        if ($extension === 'jpeg') {
            $extension = 'jpg';
        }

        $binary = base64_decode($matches[2], true);
        if ($binary === false) {
            return $existingPath;
        }

        $filename = trim($folder, '/').'/'.Str::uuid().'.'.$extension;
        Storage::disk('public')->put($filename, $binary);

        return $filename;
    }

    public static function url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (Str::startsWith($path, 'data:')) {
            return $path;
        }

        $relativePath = self::extractStoragePath($path);

        if (! $relativePath) {
            return $path;
        }

        return self::publicBaseUrl().'/storage/'.$relativePath;
    }

    public static function delete(?string $path): void
    {
        if (! $path || Str::startsWith($path, ['http://', 'https://', 'data:'])) {
            return;
        }

        $relativePath = self::normalizeStoredPath($path) ?? $path;

        if (Storage::disk('public')->exists($relativePath)) {
            Storage::disk('public')->delete($relativePath);
        }
    }

    private static function isDataUrl(string $value): bool
    {
        return Str::startsWith($value, 'data:image/');
    }

    private static function normalizeStoredPath(string $value): ?string
    {
        if (Str::contains($value, '..')) {
            return null;
        }

        return self::extractStoragePath($value) ?? $value;
    }

    private static function extractStoragePath(string $value): ?string
    {
        if (Str::startsWith($value, 'data:')) {
            return null;
        }

        if (Str::contains($value, '/storage/')) {
            $path = Str::after($value, '/storage/');

            return $path !== '' ? ltrim($path, '/') : null;
        }

        if (! Str::startsWith($value, ['http://', 'https://'])) {
            return ltrim($value, '/');
        }

        return null;
    }

    private static function publicBaseUrl(): string
    {
        if (request()->getSchemeAndHttpHost()) {
            return request()->getSchemeAndHttpHost();
        }

        return rtrim((string) config('app.url'), '/');
    }
}
