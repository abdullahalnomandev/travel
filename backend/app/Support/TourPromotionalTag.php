<?php

namespace App\Support;

class TourPromotionalTag
{
    public const DEFAULT_COLOR = '#E11D48';

    /**
     * @return array<string, mixed>
     */
    public static function validationRules(): array
    {
        return [
            'promo_ribbon_text' => ['nullable', 'string', 'max:120'],
            'promo_ribbon_color' => ['nullable', 'string', 'max:7', 'regex:/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/'],
            'promotional_tag' => ['nullable', 'array'],
            'promotional_tag.text' => ['nullable', 'string', 'max:120'],
            'promotional_tag.color' => ['nullable', 'string', 'max:7', 'regex:/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/'],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{text: string, color: string}
     */
    public static function fromRequest(array $data): array
    {
        $nested = $data['promotional_tag'] ?? null;
        if (is_array($nested)) {
            $text = isset($nested['text']) && is_string($nested['text']) ? trim($nested['text']) : '';
            $color = isset($nested['color']) && is_string($nested['color']) ? trim($nested['color']) : '';

            return self::normalizePair($text, $color);
        }

        $text = isset($data['promo_ribbon_text']) && is_string($data['promo_ribbon_text'])
            ? trim($data['promo_ribbon_text'])
            : '';
        $color = isset($data['promo_ribbon_color']) && is_string($data['promo_ribbon_color'])
            ? trim($data['promo_ribbon_color'])
            : '';

        return self::normalizePair($text, $color);
    }

    /**
     * @return array{text: string, color: string|null}
     */
    public static function normalizePair(string $text, string $color): array
    {
        $text = mb_substr(trim($text), 0, 120);

        if ($text === '') {
            return ['text' => '', 'color' => null];
        }

        return [
            'text' => $text,
            'color' => self::normalizeColor($color),
        ];
    }

    /**
     * @return array{text: string, color: string}|null
     */
    public static function forApi(?string $text, ?string $color): ?array
    {
        $pair = self::normalizePair(is_string($text) ? $text : '', is_string($color) ? $color : '');

        if ($pair['text'] === '') {
            return null;
        }

        return [
            'text' => $pair['text'],
            'color' => $pair['color'] ?? self::DEFAULT_COLOR,
        ];
    }

    public static function normalizeColor(?string $color): string
    {
        $color = is_string($color) ? trim($color) : '';

        if ($color === '') {
            return self::DEFAULT_COLOR;
        }

        if (preg_match('/^#([A-Fa-f0-9]{3})$/', $color, $m)) {
            $hex = $m[1];
            $color = '#'.$hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
        }

        if (preg_match('/^#[A-Fa-f0-9]{6}$/', $color)) {
            return strtoupper($color);
        }

        return self::DEFAULT_COLOR;
    }
}
