<?php

namespace App\Models;

use App\Services\Bokun\BokunClient;
use Illuminate\Database\Eloquent\Model;

class BokunSetting extends Model
{
    public const SYNC_RUNNING = 'running';

    public const SYNC_SUCCESS = 'success';

    public const SYNC_FAILED = 'failed';

    public const STALE_MINUTES = 20;

    protected $table = 'bokun_settings';

    protected $fillable = [
        'access_key',
        'secret_key',
        'currency',
        'last_synced_at',
        'last_sync_status',
        'last_sync_error',
        'last_sync_created',
        'last_sync_updated',
        'last_sync_new_tour_ids',
    ];

    protected $hidden = [
        'secret_key',
    ];

    protected function casts(): array
    {
        return [
            'secret_key' => 'encrypted',
            'last_synced_at' => 'datetime',
            'last_sync_created' => 'integer',
            'last_sync_updated' => 'integer',
            'last_sync_new_tour_ids' => 'array',
        ];
    }

    public static function singleton(): self
    {
        return static::query()->firstOrCreate(
            ['id' => 1],
            [
                'currency' => config('services.bokun.currency', 'USD'),
            ]
        );
    }

    public function hasCredentials(): bool
    {
        return filled($this->access_key) && filled($this->secret_key);
    }

    public function isReady(): bool
    {
        $account = BokunAccount::primary();

        if ($account?->hasCredentials()) {
            return true;
        }

        return $this->hasCredentials();
    }

    public function apiClient(): BokunClient
    {
        $account = BokunAccount::primary();

        if ($account?->hasCredentials()) {
            return BokunClient::forAccount($account);
        }

        return BokunClient::forSettings($this);
    }

    public function isSyncRunning(): bool
    {
        if ($this->last_sync_status !== self::SYNC_RUNNING) {
            return false;
        }

        if ($this->updated_at && $this->updated_at->lte(now()->subMinutes(self::STALE_MINUTES))) {
            return false;
        }

        return true;
    }

    public function releaseStaleSync(): bool
    {
        if ($this->last_sync_status !== self::SYNC_RUNNING) {
            return false;
        }

        if ($this->updated_at && $this->updated_at->gt(now()->subMinutes(self::STALE_MINUTES))) {
            return false;
        }

        $this->update([
            'last_sync_status' => self::SYNC_FAILED,
            'last_sync_error' => 'Previous sync timed out. Please try again.',
        ]);

        return true;
    }
}
