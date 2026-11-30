<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SitePage extends Model
{
    public const SLUG_ABOUT = 'about';

    public const SLUG_TERMS = 'terms';

    public const SLUG_PRIVACY = 'privacy';

    public const SLUG_COOKIES = 'cookies';

    /** @var list<string> */
    public const SLUGS = [
        self::SLUG_ABOUT,
        self::SLUG_TERMS,
        self::SLUG_PRIVACY,
        self::SLUG_COOKIES,
    ];

    protected $fillable = [
        'slug',
        'title',
        'body',
        'meta_title',
        'meta_description',
        'is_published',
    ];

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function isPublished(): bool
    {
        return (bool) $this->is_published;
    }
}
