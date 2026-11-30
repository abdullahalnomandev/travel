<?php

namespace App\Support;

class BlogPostLocales
{
    public const PRIMARY = 'en';

    public const TRANSLATION_LOCALES = ['zh', 'ar', 'de', 'fr', 'it', 'es'];

    public static function isTranslationLocale(string $locale): bool
    {
        return in_array($locale, self::TRANSLATION_LOCALES, true);
    }

    public static function normalize(?string $locale): string
    {
        $locale = strtolower(trim((string) $locale));

        if ($locale === self::PRIMARY || in_array($locale, self::TRANSLATION_LOCALES, true)) {
            return $locale;
        }

        return self::PRIMARY;
    }

    public static function displayName(string $locale): string
    {
        return match ($locale) {
            'zh' => 'Chinese (Simplified)',
            'ar' => 'Arabic',
            'de' => 'German',
            'fr' => 'French',
            'it' => 'Italian',
            'es' => 'Spanish',
            default => $locale,
        };
    }

    /** Machine translation target code (MyMemory / similar). */
    public static function translationTargetCode(string $locale): string
    {
        return match ($locale) {
            'zh' => 'zh-CN',
            default => $locale,
        };
    }

    /** @deprecated Use translationTargetCode() */
    public static function googleTranslateTarget(string $locale): string
    {
        return self::translationTargetCode($locale);
    }
}
