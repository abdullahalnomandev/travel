<?php

namespace App\Services;

use App\Models\Coupon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CouponManagementService
{
    public function __construct(private readonly CouponService $couponService) {}

    public function paginate(?int $vendorId, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $query = $this->baseQuery($vendorId);

        $search = trim($filters['search'] ?? '');

        if ($search !== '') {
            $query->where('code', 'like', '%'.Str::upper($search).'%');
        }

        $status = $filters['status'] ?? '';

        if ($status && $status !== 'All Statuses') {
            $this->applyStatusFilter($query, $status);
        }

        $type = $filters['type'] ?? '';

        if ($type && $type !== 'All Types') {
            $dbType = $this->couponService->mapFrontendTypeToDb($type);
            $query->where('type', $dbType);
        }

        return $query
            ->orderByDesc('created_at')
            ->paginate($perPage);
    }

    public function create(?int $vendorId, int $createdBy, array $data): Coupon
    {
        $code = Str::upper(trim($data['code']));

        if (Coupon::query()->where('code', $code)->exists()) {
            throw ValidationException::withMessages([
                'code' => ['This coupon code is already in use.'],
            ]);
        }

        $type = $this->couponService->mapFrontendTypeToDb($data['type']);
        $statusAttrs = $this->couponService->mapFrontendStatusToAttributes($data['status'] ?? 'Active');

        return Coupon::query()->create([
            'vendor_id' => $vendorId,
            'created_by' => $createdBy,
            'code' => $code,
            'type' => $type,
            'value' => $this->normalizeValue($type, (float) $data['value']),
            'min_purchase' => (int) round(((float) ($data['minPurchase'] ?? 0)) * 100),
            'usage_limit' => $this->normalizeUsageLimit($data['usageLimit'] ?? null),
            'expires_at' => ! empty($data['expiry']) ? $data['expiry'].' 23:59:59' : null,
            'starts_at' => $statusAttrs['starts_at'],
            'is_disabled' => $statusAttrs['is_disabled'],
        ]);
    }

    public function update(Coupon $coupon, ?int $vendorId, array $data): Coupon
    {
        if ($vendorId !== null && (int) $coupon->vendor_id !== $vendorId) {
            abort(404);
        }

        if ($vendorId === null && $coupon->vendor_id !== null) {
            abort(404);
        }

        $code = Str::upper(trim($data['code'] ?? $coupon->code));

        if (Coupon::query()->where('code', $code)->where('id', '!=', $coupon->id)->exists()) {
            throw ValidationException::withMessages([
                'code' => ['This coupon code is already in use.'],
            ]);
        }

        $type = $this->couponService->mapFrontendTypeToDb($data['type'] ?? $this->couponService->mapDbTypeToFrontend($coupon->type));
        $statusLabel = $data['status'] ?? 'Active';
        if (! in_array($statusLabel, ['Active', 'Scheduled', 'Disabled'], true)) {
            $statusLabel = 'Active';
        }
        $statusAttrs = $this->couponService->mapFrontendStatusToAttributes($statusLabel);

        $coupon->update([
            'code' => $code,
            'type' => $type,
            'value' => $this->normalizeValue($type, (float) $data['value']),
            'min_purchase' => (int) round(((float) ($data['minPurchase'] ?? 0)) * 100),
            'usage_limit' => $this->normalizeUsageLimit($data['usageLimit'] ?? null),
            'expires_at' => ! empty($data['expiry']) ? $data['expiry'].' 23:59:59' : null,
            'starts_at' => $statusAttrs['starts_at'],
            'is_disabled' => $statusAttrs['is_disabled'],
        ]);

        return $coupon->fresh();
    }

    public function delete(Coupon $coupon, ?int $vendorId): void
    {
        if ($vendorId !== null && (int) $coupon->vendor_id !== $vendorId) {
            abort(404);
        }

        if ($vendorId === null && $coupon->vendor_id !== null) {
            abort(404);
        }

        $coupon->delete();
    }

    private function baseQuery(?int $vendorId): Builder
    {
        $query = Coupon::query();

        if ($vendorId === null) {
            return $query->forAdmin();
        }

        return $query->forVendor($vendorId);
    }

    private function applyStatusFilter(Builder $query, string $status): void
    {
        match ($status) {
            'Disabled' => $query->where('is_disabled', true),
            'Expired' => $query
                ->where('is_disabled', false)
                ->where('expires_at', '<', now())
                ->where(function (Builder $inner) {
                    $inner->whereNull('usage_limit')
                        ->orWhereColumn('used_count', '<', 'usage_limit');
                }),
            'Reached' => $query
                ->where('is_disabled', false)
                ->whereNotNull('usage_limit')
                ->whereColumn('used_count', '>=', 'usage_limit'),
            'Scheduled' => $query
                ->where('is_disabled', false)
                ->whereNotNull('starts_at')
                ->where('starts_at', '>', now())
                ->where(function (Builder $inner) {
                    $inner->whereNull('expires_at')->orWhere('expires_at', '>=', now());
                }),
            'Active' => $query
                ->where('is_disabled', false)
                ->where(function (Builder $inner) {
                    $inner->whereNull('starts_at')->orWhere('starts_at', '<=', now());
                })
                ->where(function (Builder $inner) {
                    $inner->whereNull('expires_at')->orWhere('expires_at', '>=', now());
                })
                ->where(function (Builder $inner) {
                    $inner->whereNull('usage_limit')
                        ->orWhereColumn('used_count', '<', 'usage_limit');
                }),
            default => null,
        };
    }

    private function normalizeUsageLimit(mixed $limit): int
    {
        if ($limit === null || $limit === '') {
            throw ValidationException::withMessages([
                'usageLimit' => ['Usage limit is required (minimum 1).'],
            ]);
        }

        $parsed = (int) $limit;

        if ($parsed < 1) {
            throw ValidationException::withMessages([
                'usageLimit' => ['Usage limit must be at least 1.'],
            ]);
        }

        return $parsed;
    }

    private function normalizeValue(string $type, float $value): int
    {
        if ($type === Coupon::TYPE_FIXED) {
            return (int) round($value * 100);
        }

        return (int) max(1, min(100, round($value)));
    }
}
