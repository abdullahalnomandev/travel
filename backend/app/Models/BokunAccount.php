<?php

namespace App\Models;

use App\Services\Bokun\BokunClient;
use App\Services\Bokun\BokunException;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;

class BokunAccount extends Model
{
    protected $fillable = [
        'name',
        'access_key',
        'secret_key',
        'currency',
        'is_active',
        'archived_at',
    ];

    protected $hidden = [
        'secret_key',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'archived_at' => 'datetime',
        ];
    }

    protected function secretKey(): Attribute
    {
        return Attribute::make(
            get: function (?string $value): ?string {
                if ($value === null || $value === '') {
                    return null;
                }

                // Legacy rows stored before the encrypted cast (plain text).
                if (! str_starts_with($value, 'eyJpdiI6')) {
                    return $value;
                }

                try {
                    return Crypt::decryptString($value);
                } catch (DecryptException) {
                    return null;
                }
            },
            set: function (?string $value): ?string {
                if ($value === null || $value === '') {
                    return null;
                }

                return Crypt::encryptString($value);
            },
        );
    }

    public function hasSecretKeyStored(): bool
    {
        return filled($this->getRawOriginal('secret_key'));
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /** First active account by id — used for tour sync default and fallback API calls. */
    public static function primary(): ?self
    {
        return static::query()->active()->orderBy('id')->first();
    }

    /**
     * Active account linked to the tour, else primary (legacy tours without bokun_account_id).
     */
    public static function resolveForTour(Tour $tour): ?self
    {
        if ((int) $tour->bokun_account_id > 0) {
            $linked = $tour->relationLoaded('bokunAccount') && $tour->bokunAccount
                ? $tour->bokunAccount
                : $tour->loadMissing('bokunAccount')->bokunAccount;

            if ($linked && $linked->is_active && $linked->hasCredentials()) {
                return $linked;
            }
        }

        return static::primary();
    }

    public static function hasApiAccessForTour(Tour $tour): bool
    {
        $account = static::resolveForTour($tour);
        if ($account?->hasCredentials()) {
            return true;
        }

        return BokunSetting::singleton()->hasCredentials();
    }

    /**
     * Bókun REST client for this tour's supplier account (reserve, availability, confirm).
     */
    public static function apiClientForTour(Tour $tour): BokunClient
    {
        $account = static::resolveForTour($tour);
        if ($account?->hasCredentials()) {
            return BokunClient::forAccount($account);
        }

        $settings = BokunSetting::singleton();
        if ($settings->hasCredentials()) {
            return BokunClient::forSettings($settings);
        }

        throw new BokunException('Bókun is not connected.');
    }

    public static function activeCount(): int
    {
        return static::query()->active()->count();
    }

    public function hasCredentials(): bool
    {
        return filled($this->access_key) && filled($this->secret_key);
    }

    public function archive(): void
    {
        $this->update([
            'is_active' => false,
            'archived_at' => now(),
        ]);
    }

    public function restore(): void
    {
        $this->update([
            'is_active' => true,
            'archived_at' => null,
        ]);
    }
}
