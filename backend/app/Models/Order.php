<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class Order extends Model
{
    public const STATUS_DRAFT = 'draft';

    public const STATUS_ACTIVE = 'active';

    public const STATUS_CANCELED = 'canceled';

    public const STATUS_COMPLETE = 'complete';

    /** @deprecated Legacy DB value — normalized to active */
    public const STATUS_REFUND_REQUESTED = 'refund_requested';

    /** @deprecated Legacy DB value — normalized to complete */
    public const STATUS_REFUNDED = 'refunded';

    /** @deprecated Use STATUS_DRAFT */
    public const STATUS_PENDING = self::STATUS_DRAFT;

    /** @deprecated Use STATUS_ACTIVE */
    public const STATUS_PAID = self::STATUS_ACTIVE;

    /** @deprecated Use STATUS_COMPLETE */
    public const STATUS_COMPLETED = self::STATUS_COMPLETE;

    /** @deprecated Use STATUS_CANCELED */
    public const STATUS_CANCELLED = self::STATUS_CANCELED;

    /** @deprecated Use STATUS_DRAFT */
    public const STATUS_FAILED = self::STATUS_DRAFT;

    public static function normalizeStatus(string $status): string
    {
        return match (strtolower($status)) {
            'pending', 'failed' => self::STATUS_DRAFT,
            'paid', 'confirmed' => self::STATUS_ACTIVE,
            'completed', 'complete', self::STATUS_REFUNDED => self::STATUS_COMPLETE,
            'refund_requested', 'refund requested' => self::STATUS_ACTIVE,
            'cancelled' => self::STATUS_CANCELED,
            self::STATUS_DRAFT, self::STATUS_ACTIVE, self::STATUS_CANCELED, self::STATUS_COMPLETE => $status,
            default => $status,
        };
    }

    public const BOKUN_RESERVED = 'reserved';

    public const BOKUN_CONFIRMED = 'confirmed';

    public const BOKUN_ABORTED = 'aborted';

    public const BOKUN_FAILED = 'failed';

    protected $fillable = [
        'order_number',
        'tour_id',
        'tour_option_id',
        'tour_slug',
        'customer_name',
        'customer_email',
        'customer_phone',
        'notes',
        'tour_title',
        'tour_location',
        'tour_image',
        'tour_description',
        'tour_option_name',
        'tour_option_description',
        'tour_duration',
        'tour_date',
        'tour_time',
        'adults',
        'children',
        'passengers',
        'unit_price',
        'guest_count',
            'subtotal_amount',
            'product_discount',
            'coupon_discount',
            'total_amount',
        'bokun_total_amount',
        'bokun_currency',
        'commission_percent',
        'commission_amount',
        'vendor_payable',
        'cancellation_hours',
        'cancellation_initiated_by',
        'cancellation_reason',
        'currency',
        'status',
        'paid_at',
        'cancelled_at',
        'completed_at',
        'review_reminder_count',
        'review_reminder_last_sent_at',
        'ticket_pdf_path',
        'fulfilled_at',
        'user_id',
        'coupon_id',
        'coupon_snapshot',
        'bokun_confirmation_code',
        'bokun_booking_id',
        'bokun_status',
        'bokun_start_time_id',
        'bokun_rate_id',
        'bokun_answers',
        'bokun_pickup_place_id',
        'bokun_dropoff_place_id',
        'bokun_reserved_at',
        'bokun_confirmed_at',
    ];

    protected function casts(): array
    {
        return [
            'tour_date' => 'date',
            'adults' => 'integer',
            'children' => 'integer',
            'passengers' => 'array',
            'unit_price' => 'integer',
            'guest_count' => 'integer',
            'subtotal_amount' => 'integer',
            'product_discount' => 'integer',
            'coupon_discount' => 'integer',
            'coupon_snapshot' => 'array',
            'total_amount' => 'integer',
            'bokun_total_amount' => 'integer',
            'commission_percent' => 'float',
            'commission_amount' => 'integer',
            'vendor_payable' => 'integer',
            'cancellation_hours' => 'integer',
            'paid_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'completed_at' => 'datetime',
            'review_reminder_count' => 'integer',
            'review_reminder_last_sent_at' => 'datetime',
            'fulfilled_at' => 'datetime',
            'bokun_booking_id' => 'integer',
            'bokun_start_time_id' => 'integer',
            'bokun_rate_id' => 'integer',
            'bokun_answers' => 'array',
            'bokun_pickup_place_id' => 'integer',
            'bokun_dropoff_place_id' => 'integer',
            'bokun_reserved_at' => 'datetime',
            'bokun_confirmed_at' => 'datetime',
        ];
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function bokunPlaceLabel(?int $placeId): ?string
    {
        if (! $placeId || ! $this->tour_id) {
            return null;
        }

        $label = BokunTourLocation::query()
            ->where('tour_id', $this->tour_id)
            ->where('bokun_pickup_place_id', $placeId)
            ->value('location');

        return is_string($label) && $label !== '' ? $label : null;
    }

    public function vendorPayload(): array
    {
        return [
            'id' => null,
            'name' => 'Platform',
            'is_platform' => true,
        ];
    }

    public function scopeForAdminDashboard(Builder $query): Builder
    {
        return $query;
    }

    public function scopeForVendorDashboard(Builder $query, int $vendorId): Builder
    {
        return $query->whereRaw('0 = 1');
    }

    public function scopeForUser(Builder $query, User $user): Builder
    {
        return $query->where(function (Builder $builder) use ($user) {
            $builder->where('user_id', $user->id)
                ->orWhere('customer_email', $user->email);
        });
    }

    public function tourOption(): BelongsTo
    {
        return $this->belongsTo(TourOption::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class);
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    public function couponScope(): ?string
    {
        $scope = $this->coupon_snapshot['scope'] ?? null;

        if (in_array($scope, ['admin', 'vendor'], true)) {
            return $scope;
        }

        $this->loadMissing('coupon');

        if ($this->coupon === null || ! $this->coupon instanceof Coupon) {
            return null;
        }

        return $this->coupon->isAdminCoupon() ? 'admin' : 'vendor';
    }

    /**
     * Whether this order's discount was subsidized by an admin-issued coupon
     * (vs. a vendor's own coupon). Uses the checkout snapshot first so scope
     * stays correct after the live coupon row is deleted.
     */
    public function isAdminCouponDiscount(): bool
    {
        if ((int) $this->coupon_discount <= 0) {
            return false;
        }

        return $this->couponScope() === 'admin';
    }

    /** The portion of this order's discount the vendor pays for themselves. */
    public function vendorAbsorbedDiscountCents(): int
    {
        return ($this->coupon_discount > 0 && ! $this->isAdminCouponDiscount())
            ? (int) $this->coupon_discount
            : 0;
    }

    public function productDiscountCents(): int
    {
        return max(0, (int) $this->product_discount);
    }

    /** The portion of this order's discount the platform subsidizes. */
    public function adminAbsorbedDiscountCents(): int
    {
        $adminCoupon = $this->isAdminCouponDiscount() ? (int) $this->coupon_discount : 0;

        return $this->productDiscountCents() + $adminCoupon;
    }

    /**
     * Cash the platform retains after the vendor is paid — customer total minus
     * vendor payable. Null until commission has been snapshotted on vendor tours.
     */
    public function platformKeepsCents(): ?int
    {
        if ($this->getRawOriginal('vendor_payable') !== null) {
            return (int) $this->total_amount - (int) $this->vendor_payable;
        }

        return (int) $this->total_amount;
    }

    public function review(): HasOne
    {
        return $this->hasOne(TourReview::class);
    }

    public function getRouteKeyName(): string
    {
        return 'order_number';
    }

    public function getAdminStatusLabelAttribute(): string
    {
        $status = self::normalizeStatus((string) $this->status);

        $paymentPaid = $this->payment?->status === Payment::STATUS_PAID;

        if ($status === self::STATUS_DRAFT && $paymentPaid) {
            return 'Active';
        }

        if ($status === self::STATUS_ACTIVE && ! $paymentPaid) {
            return 'Draft';
        }

        return match ($status) {
            self::STATUS_DRAFT => 'Draft',
            self::STATUS_ACTIVE => 'Active',
            self::STATUS_COMPLETE => 'Complete',
            self::STATUS_CANCELED => 'Canceled',
            default => ucfirst(str_replace('_', ' ', $status)),
        };
    }

    public static function generateOrderNumber(): string
    {
        do {
            $number = 'ORD-'.strtoupper(Str::random(8));
        } while (self::query()->where('order_number', $number)->exists());

        return $number;
    }

    public function isPaid(): bool
    {
        return self::normalizeStatus((string) $this->status) === self::STATUS_ACTIVE;
    }

    public function isCompleted(): bool
    {
        return $this->isPaid();
    }

    public function guestLabel(): string
    {
        $passengers = collect($this->passengers ?? [])
            ->filter(fn ($row) => is_array($row) && (int) ($row['quantity'] ?? 0) > 0);

        if ($passengers->isNotEmpty()) {
            return $passengers
                ->map(function ($row) {
                    $quantity = (int) $row['quantity'];
                    $title = $row['title'] ?? 'Guest';

                    return $quantity.' '.$title;
                })
                ->implode(', ');
        }

        $parts = [];

        if ((int) $this->adults > 0) {
            $parts[] = $this->adults.' adult'.((int) $this->adults === 1 ? '' : 's');
        }

        if ((int) $this->children > 0) {
            $parts[] = $this->children.' child'.((int) $this->children === 1 ? '' : 'ren');
        }

        return $parts !== [] ? implode(', ', $parts) : '1 guest';
    }
}
