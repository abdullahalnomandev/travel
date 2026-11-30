<?php

namespace App\Models;

use App\Support\TourProductDiscount;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Builder;

class Tour extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'location',
        'location_description',
        'category',
        'category_id',
        'duration',
        'cancellation_time',
        'max_guests',
        'min_age',
        'description',
        'tour_plan_intro',
        'tour_plan',
        'map_points',
        'highlights',
        'included_items',
        'image',
        'video_url',
        'youtube_urls',
        'base_price',
        'from_price',
        'adult_price',
        'child_price',
        'discount_type',
        'discount_value',
        'currency',
        'is_active',
        'is_featured',
        'promo_ribbon_text',
        'promo_ribbon_color',
        'from_bokun',
        'bokun_id',
        'bokun_account_id',
        'experience_id',
        'bokun_booking_type',
        'bokun_capacity_type',
        'bokun_activity_categories',
        'bokun_pricing_categories',
        'bokun_last_synced_at',
        'avg_rating',
        'reviews_count',
        'suspended_at',
        'suspended_by',
        'suspension_reason',
    ];

    protected function casts(): array
    {
        return [
            'base_price' => 'integer',
            'from_price' => 'integer',
            'discount_value' => 'integer',
            'cancellation_time' => 'integer',
            'max_guests' => 'integer',
            'min_age' => 'integer',
            'highlights' => 'array',
            'tour_plan' => 'array',
            'map_points' => 'array',
            'included_items' => 'array',
            'youtube_urls' => 'array',
            'is_active' => 'boolean',
            'suspended_at' => 'datetime',
            'suspended_by' => 'integer',
            'is_featured' => 'boolean',
            'from_bokun' => 'boolean',
            'bokun_id' => 'integer',
            'bokun_account_id' => 'integer',
            'experience_id' => 'integer',
            'category_id' => 'integer',
            'bokun_activity_categories' => 'array',
            'bokun_pricing_categories' => 'array',
            'bokun_last_synced_at' => 'datetime',
            'avg_rating' => 'float',
            'reviews_count' => 'integer',
        ];
    }

    public function suspendedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'suspended_by');
    }

    public function categoryRecord(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function bokunAccount(): BelongsTo
    {
        return $this->belongsTo(BokunAccount::class, 'bokun_account_id');
    }

    public function timelineEvents(): HasMany
    {
        return $this->hasMany(TourTimelineEvent::class)->orderBy('id');
    }

    public function isFromBokun(): bool
    {
        return (bool) $this->from_bokun && $this->bokun_id;
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query
            ->where('is_active', true)
            ->whereNull('suspended_at');
    }

    public function scopeAdminOwned(Builder $query): Builder
    {
        return $query;
    }

    public function isPublished(): bool{
        return (bool) $this->is_active && $this->suspended_at === null;
    }

    public function isSuspended(): bool
    {
        return $this->suspended_at !== null;
    }

    public static function distinctCategories(): array
    {
        return Category::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Category $category) => [
                'id' => $category->id,
                'name' => $category->name,
            ])
            ->values()
            ->all();
    }

    public function lowestPriceCents(): int
    {
        $candidates = [];

        foreach (['from_price', 'base_price', 'adult_price'] as $field) {
            $value = (int) ($this->{$field} ?? 0);
            if ($value > 0) {
                $candidates[] = $value;
            }
        }

        $options = collect();
        if ($this->relationLoaded('activeOptions')) {
            $options = $this->activeOptions;
        } elseif ($this->relationLoaded('options')) {
            $options = $this->options;
        }

        foreach ($options as $option) {
            $value = (int) ($option->price ?? 0);
            if ($value > 0) {
                $candidates[] = $value;
            }
        }

        return $candidates !== [] ? min($candidates) : 0;
    }

    public function discountedCents(int $originalCents): int
    {
        return TourProductDiscount::applyToTour($this, $originalCents);
    }

    public function salePriceCents(): int
    {
        return $this->discountedCents($this->lowestPriceCents());
    }

    public static function localPricingCategories(): array
    {
        return [
            [
                'id' => 'adult',
                'title' => 'Adult',
                'fullTitle' => 'Adult (Age 19-99)',
                'ticketCategory' => 'ADULT',
                'occupancy' => 1,
                'groupSize' => null,
                'ageQualified' => true,
                'minAge' => 19,
                'maxAge' => 99,
                'defaultCategory' => true,
            ],
            [
                'id' => 'child',
                'title' => 'Child',
                'fullTitle' => 'Child (Age 18 and younger)',
                'ticketCategory' => 'CHILD',
                'occupancy' => 1,
                'groupSize' => null,
                'ageQualified' => true,
                'minAge' => 0,
                'maxAge' => 18,
                'defaultCategory' => false,
            ],
        ];
    }

    public function publicPricingCategories(): array
    {
        if ($this->isFromBokun()) {
            $categories = collect($this->bokun_pricing_categories ?? [])
                ->filter(fn ($category) => is_array($category)
                    && filled($category['id'] ?? null)
                    && empty($category['internalUseOnly']))
                ->map(fn ($category) => $this->normalizePricingCategory($category))
                ->values();

            if ($categories->isNotEmpty()) {
                return $categories->all();
            }
        }

        return self::localPricingCategories();
    }

    public function resolvePassengerSelections(array $input): array
    {
        $categories = collect($this->publicPricingCategories())->keyBy(fn ($category) => (string) $category['id']);
        $selected = [];
        $rows = $input['passengers'] ?? null;

        if (is_array($rows) && $rows !== []) {
            foreach ($rows as $row) {
                if (! is_array($row)) {
                    continue;
                }

                $id = (string) ($row['id'] ?? $row['pricingCategoryId'] ?? $row['pricing_category_id'] ?? '');
                $quantity = (int) ($row['quantity'] ?? $row['qty'] ?? 0);

                if ($quantity < 1 || ! $categories->has($id)) {
                    continue;
                }

                $selected[] = $this->passengerRow($categories->get($id), $quantity);
            }

            return $selected;
        }

        $adults = (int) ($input['adults'] ?? 0);
        $children = (int) ($input['children'] ?? 0);
        $adultAssigned = false;

        foreach ($categories as $category) {
            $ticket = strtoupper((string) ($category['ticketCategory'] ?? ''));
            $id = (string) $category['id'];
            $quantity = 0;

            if ($this->isChildLikeTicket($ticket) || $id === 'child') {
                $quantity = $children;
            } elseif (! $adultAssigned && ($ticket === 'ADULT' || ! empty($category['defaultCategory']) || $id === 'adult')) {
                $quantity = $adults;
                $adultAssigned = true;
            }

            if ($quantity > 0) {
                $selected[] = $this->passengerRow($category, $quantity);
            }
        }

        if ($selected === [] && $adults > 0 && $categories->isNotEmpty()) {
            $selected[] = $this->passengerRow($categories->first(), $adults);
        }

        return $selected;
    }

    public function passengerCounts(array $passengers): array
    {
        $adults = 0;
        $children = 0;

        foreach ($passengers as $row) {
            $quantity = (int) ($row['quantity'] ?? 0);

            if ($this->isChildLikeTicket($row['ticketCategory'] ?? null)) {
                $children += $quantity;
            } else {
                $adults += $quantity;
            }
        }

        return [
            'adults' => $adults,
            'children' => $children,
            'guest_count' => $adults + $children,
        ];
    }

    public function fallbackPriceCentsForCategory(array $category, ?int $optionPrice = null): int
    {
        $adult = (int) ($this->adult_price ?: $optionPrice ?: $this->from_price ?: 0);
        $child = (int) ($this->child_price ?: $adult);

        return $this->isChildLikeTicket($category['ticketCategory'] ?? null) ? $child : $adult;
    }

    public function isChildLikeTicket(?string $ticketCategory): bool
    {
        return in_array(strtoupper((string) $ticketCategory), ['CHILD', 'INFANT', 'YOUTH', 'TEEN', 'JUNIOR'], true);
    }

    public function isUnitPricedCategory(array $category): bool
    {
        $ticket = strtoupper((string) ($category['ticketCategory'] ?? ''));

        if (in_array($ticket, ['VEHICLE', 'GROUP', 'UNIT', 'BOAT', 'CAR'], true)) {
            return true;
        }

        if (in_array($ticket, ['ADULT', 'CHILD', 'INFANT', 'YOUTH', 'TEEN', 'JUNIOR', 'SENIOR', 'STUDENT', 'PERSON'], true)) {
            return false;
        }

        if (! empty($category['ageQualified'])) {
            return false;
        }

        $title = strtoupper((string) ($category['title'] ?? ''));

        return in_array($title, ['VEHICLE', 'CAR', 'VAN', 'BOAT', 'GROUP'], true)
            || str_contains($title, 'VEHICLE');
    }

    public function isUnitPriced(): bool
    {
        $categories = $this->publicPricingCategories();

        if ($categories === []) {
            return false;
        }

        foreach ($categories as $category) {
            if (! $this->isUnitPricedCategory($category)) {
                return false;
            }
        }

        return true;
    }

    public function maxBookingQuantity(TourOption $option): int
    {
        $max = $option->maxGuests($this->isUnitPriced() ? null : $this->max_guests);

        if ($max && $max > 0) {
            return $this->isUnitPriced() ? $max : min(50, $max);
        }

        return $this->isUnitPriced() ? 1 : 50;
    }

    /**
     * @param  array<int, array<string, mixed>>  $passengers
     * @param  array<string, int>  $liveById
     */
    public function subtotalCentsForPassengers(array $passengers, TourOption $option, array $liveById = []): int
    {
        return (int) collect($passengers)->sum(function (array $row) use ($option, $liveById) {
            $cents = $this->siteListCentsForPassengerRow($row, $option, $liveById);
            $guestQty = (int) ($row['quantity'] ?? 0);

            return $cents * $this->billingQuantityForPassengerRow($row, $guestQty);
        });
    }

    /**
     * Per-passenger list price for checkout (matches strike-through on the site when a product discount is active).
     *
     * @param  array<string, int>  $liveById
     * @return array<int, array<string, mixed>>
     */
    public function passengersWithSiteListCents(array $passengers, TourOption $option, array $liveById = []): array
    {
        return array_map(function (array $row) use ($option, $liveById) {
            $cents = $this->siteListCentsForPassengerRow($row, $option, $liveById);

            return [
                ...$row,
                'price_cents' => $cents,
                'price' => round($cents / 100, 2),
            ];
        }, $passengers);
    }

    /**
     * @param  array<string, mixed>  $row
     * @param  array<string, int>  $liveById
     */
    public function siteListCentsForPassengerRow(array $row, TourOption $option, array $liveById = []): int
    {
        $id = (string) ($row['id'] ?? '');
        $live = (int) ($liveById[$id] ?? $liveById['_default'] ?? 0);
        $catalog = $this->fallbackPriceCentsForCategory($row, $option->price);

        if (TourProductDiscount::isActive($this)) {
            return max($live, $catalog);
        }

        return $live > 0 ? $live : $catalog;
    }

    /**
     * Group / vehicle rates bill once per booking; pax count is only for capacity & Bókun passengers[].
     */
    public function billingQuantityForPassengerRow(array $row, int $guestQuantity): int
    {
        if ($guestQuantity < 1) {
            return 0;
        }

        if ($this->isUnitPricedCategory($row)) {
            return 1;
        }

        return $guestQuantity;
    }

    public function adultPricingCategoryId(): ?int
    {
        return $this->pricingCategoryIdByType(['adult', 'grown']);
    }

    /**
     * Bókun default pricing category after sync (matches defaultCategory on pricing_categories).
     *
     * @return array<string, mixed>|null
     */
    public function defaultPricingCategory(): ?array
    {
        foreach ($this->publicPricingCategories() as $category) {
            if (! empty($category['defaultCategory'])) {
                return $category;
            }
        }

        return null;
    }

    public function defaultPricingCategoryId(): int|string|null
    {
        return $this->defaultPricingCategory()['id'] ?? null;
    }

    public function childPricingCategoryId(): ?int
    {
        return $this->pricingCategoryIdByType(['child', 'children', 'kid', 'youth', 'junior']);
    }

    private function normalizePricingCategory(array $category): array
    {
        $id = $category['id'];

        return [
            'id' => is_numeric($id) ? (int) $id : (string) $id,
            'title' => $category['title'] ?? $category['name'] ?? 'Guest',
            'fullTitle' => $category['fullTitle'] ?? $category['full_title'] ?? null,
            'ticketCategory' => $category['ticketCategory'] ?? $category['ticket_category'] ?? null,
            'occupancy' => (int) ($category['occupancy'] ?? 1),
            'groupSize' => isset($category['groupSize']) ? (int) $category['groupSize'] : (isset($category['group_size']) ? (int) $category['group_size'] : null),
            'ageQualified' => (bool) ($category['ageQualified'] ?? $category['age_qualified'] ?? false),
            'minAge' => isset($category['minAge']) ? (int) $category['minAge'] : (isset($category['min_age']) ? (int) $category['min_age'] : null),
            'maxAge' => isset($category['maxAge']) ? (int) $category['maxAge'] : (isset($category['max_age']) ? (int) $category['max_age'] : null),
            'defaultCategory' => (bool) ($category['defaultCategory'] ?? $category['default_category'] ?? false),
        ];
    }

    private function passengerRow(array $category, int $quantity): array
    {
        $id = $category['id'];

        return [
            'id' => is_numeric($id) ? (int) $id : (string) $id,
            'title' => $category['title'] ?? 'Guest',
            'ticketCategory' => $category['ticketCategory'] ?? null,
            'quantity' => $quantity,
            'occupancy' => (int) ($category['occupancy'] ?? 1),
        ];
    }

    private function pricingCategoryIdByType(array $needles): ?int
    {
        $categories = $this->publicPricingCategories();

        foreach ($categories as $category) {
            $title = strtolower((string) ($category['title'] ?? $category['name'] ?? ''));
            $ticket = strtolower((string) ($category['ticketCategory'] ?? $category['ticket_category'] ?? ''));

            foreach ($needles as $needle) {
                if (str_contains($title, $needle) || str_contains($ticket, $needle)) {
                    $id = $category['id'] ?? null;

                    return is_numeric($id) ? (int) $id : null;
                }
            }
        }

        $first = $categories[0]['id'] ?? null;

        return is_numeric($first) ? (int) $first : null;
    }

    public function favoritedBy()
    {
        return $this->belongsToMany(User::class, 'tour_favorites')->withTimestamps();
    }

    public function options(): HasMany
    {
        return $this->hasMany(TourOption::class);
    }

    public function activeOptions(): HasMany
    {
        return $this->options()->where('is_active', true);
    }

    public function images(): HasMany
    {
        return $this->hasMany(TourImage::class)->orderBy('sort_order')->orderBy('id');
    }

    public function availabilities(): HasMany
    {
        return $this->hasMany(TourAvailability::class)->orderBy('date');
    }

    public function activeAvailabilities(): HasMany
    {
        return $this->availabilities()->where('is_active', true);
    }

    public function bokunTourLocations(): HasMany
    {
        return $this->hasMany(BokunTourLocation::class);
    }

    public function bokunTourAvailableDates(): HasMany
    {
        return $this->hasMany(BokunTourAvailableDate::class);
    }

    public function bokunTransferAvailabilitySlots(): HasMany
    {
        return $this->hasMany(BokunTransferAvailabilitySlot::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(TourReview::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function publishedReviews(): HasMany
    {
        return $this->reviews()->where('status', TourReview::STATUS_PUBLISHED);
    }

    public function getRouteKeyName(): string
    {
        return 'id';
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if (is_numeric($value)) {
            return $this->where('id', (int) $value)->firstOrFail();
        }

        return $this->where('slug', $value)->firstOrFail();
    }
}
