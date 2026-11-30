<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Category extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'bokun_key',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function tours(): HasMany
    {
        return $this->hasMany(Tour::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public static function findOrCreateByName(string $name, ?string $bokunKey = null): self
    {
        $name = trim($name);
        $bokunKey = $bokunKey !== null && $bokunKey !== ''
            ? strtoupper(str_replace([' ', '-'], '_', $bokunKey))
            : null;

        if ($bokunKey) {
            $byKey = static::query()->where('bokun_key', $bokunKey)->first();

            if ($byKey) {
                return $byKey;
            }
        }

        $byName = static::query()
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->first();

        if ($byName) {
            if ($bokunKey && ! $byName->bokun_key) {
                $byName->update(['bokun_key' => $bokunKey]);
            }

            return $byName;
        }

        $baseSlug = Str::slug($name) ?: 'category';
        $bySlug = static::query()->where('slug', $baseSlug)->first();

        if ($bySlug) {
            if ($bokunKey && ! $bySlug->bokun_key) {
                $bySlug->update(['bokun_key' => $bokunKey]);
            }

            return $bySlug;
        }

        return static::query()->create([
            'name' => $name,
            'slug' => static::uniqueSlug($name),
            'bokun_key' => $bokunKey,
            'is_active' => true,
        ]);
    }

    public static function uniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($name) ?: 'category';
        $slug = $baseSlug;
        $counter = 1;

        while (
            static::query()
                ->when($ignoreId, fn (Builder $query) => $query->where('id', '!=', $ignoreId))
                ->where('slug', $slug)
                ->exists()
        ) {
            $slug = $baseSlug.'-'.$counter;
            $counter++;
        }

        return $slug;
    }
}
