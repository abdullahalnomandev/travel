<?php

namespace App\Support;

use App\Models\Tour;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TourSearchSupport{
    public const DURATION_BUCKETS = [
        '0-2' => ['label' => '0 - 2 hours', 'patterns' => ['%0%', '%1 hour%', '%2 hour%', '%2h%']],
        '2-4' => ['label' => '2 - 4 hours', 'patterns' => ['%3 hour%', '%4 hour%', '%3h%', '%4h%']],
        '4-8' => ['label' => '4 - 8 hours', 'patterns' => ['%5 hour%', '%6 hour%', '%7 hour%', '%8 hour%', '%half day%']],
        'fullday' => ['label' => 'Fullday (+8 hours)', 'patterns' => ['%full day%', '%fullday%', '%9 hour%', '%10 hour%', '%11 hour%', '%12 hour%']],
        'multiday' => ['label' => 'Multi days', 'patterns' => ['%day%', '%night%', '%week%']],
    ];

    public static function baseQuery(): Builder{
        return Tour::query()
            ->with([
                'options' => fn ($query) => $query->where('is_active', true)->orderBy('id'),
                'images' => fn ($query) => $query->orderBy('sort_order')->orderBy('id'),
            ])
            ->published();
    }

    public static function applyFilters(Builder $query, Request $request): Builder
    {
        self::applyKindFilter($query, $request);

        if ($request->filled('search')) {
            self::applyWeightedSearch($query, $request->string('search')->toString());
        }

        if ($request->filled('location')) {
            self::applyLocationFilter($query, $request->string('location')->toString());
        }

        if ($request->filled('to')) {
            self::applyDropoffLocationFilter($query, $request->string('to')->toString());
        }

        if ($request->filled('available_date')) {
            self::applyAvailableDateFilter($query, $request->string('available_date')->toString());
        }

        if ($request->filled('category') && $request->string('category')->toString() !== 'All Categories') {
            $category = $request->string('category')->toString();
            $query->where(function ($builder) use ($category) {
                $builder->where('category', $category)
                    ->orWhere('category', 'like', '%'.$category.'%');
            });
        }

        if ($request->filled('travel_type')) {
            $travelType = $request->string('travel_type')->toString();
            $query->where(function ($builder) use ($travelType) {
                $builder->where('category', 'like', '%'.$travelType.'%')
                    ->orWhere('title', 'like', '%'.$travelType.'%')
                    ->orWhere('description', 'like', '%'.$travelType.'%');
            });
        }

        if ($request->filled('min_price')) {
            $query->whereRaw(
                'COALESCE(NULLIF(from_price, 0), NULLIF(base_price, 0), 0) >= ?',
                [(int) $request->input('min_price')]
            );
        }

        if ($request->filled('max_price')) {
            $query->whereRaw(
                'COALESCE(NULLIF(from_price, 0), NULLIF(base_price, 0), 0) <= ?',
                [(int) $request->input('max_price')]
            );
        }

        if ($request->filled('min_rating')) {
            $query->where('avg_rating', '>=', (float) $request->input('min_rating'));
        }

        if ($request->filled('ratings')) {
            $ratings = collect(explode(',', (string) $request->input('ratings')))
                ->map(fn ($value) => (int) $value)
                ->filter(fn ($value) => $value >= 1 && $value <= 5)
                ->unique()
                ->values()
                ->all();

            if ($ratings !== []) {
                $query->where(function ($builder) use ($ratings) {
                    foreach ($ratings as $rating) {
                        $builder->orWhere(function ($inner) use ($rating) {
                            $inner->where('avg_rating', '>=', $rating)
                                ->where('avg_rating', '<', $rating + 1);
                        });
                    }
                });
            }
        }

        if ($request->filled('duration')) {
            $exact = trim($request->string('duration')->toString());
            if ($exact !== '') {
                $query->where('duration', $exact);
            }
        }

        if ($request->filled('durations')) {
            $keys = collect(explode(',', (string) $request->input('durations')))
                ->map(fn ($value) => trim($value))
                ->filter()
                ->values()
                ->all();

            if ($keys !== []) {
                $query->where(function ($builder) use ($keys) {
                    foreach ($keys as $key) {
                        $bucket = self::DURATION_BUCKETS[$key] ?? null;
                        if ($bucket) {
                            $builder->orWhere(function ($durationQuery) use ($bucket) {
                                foreach ($bucket['patterns'] as $pattern) {
                                    $durationQuery->orWhere('duration', 'like', $pattern);
                                }
                            });

                            continue;
                        }

                        // Hourly transfer picker: exact `tours.duration` from catalog facets.
                        $builder->orWhere('duration', $key);
                    }
                });
            }
        }

        if ($request->filled('guests')) {
            $guests = max(1, (int) $request->input('guests'));
            $query->where(function ($builder) use ($guests) {
                $builder->whereNull('max_guests')
                    ->orWhere('max_guests', '>=', $guests);
            });
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        return $query;
    }

    /**
     * Same matching rules as admin tour list search (full phrase on each field, optional numeric IDs).
     */
    public static function applySearchTerm(Builder $query, string $search, bool $includeDescription = false): void
    {
        $search = trim($search);
        if ($search === '') {
            return;
        }

        $like = '%'.$search.'%';
        $numericTerm = ltrim($search, '#');

        $query->where(function (Builder $builder) use ($like, $numericTerm, $includeDescription) {
            $builder->where('title', 'like', $like)
                ->orWhere('location', 'like', $like)
                ->orWhere('category', 'like', $like)
                ->orWhere('slug', 'like', $like);

            if ($includeDescription) {
                $builder->orWhere('description', 'like', $like);
            }

            if ($numericTerm !== '' && ctype_digit($numericTerm)) {
                $id = (int) $numericTerm;
                $builder->orWhere('id', $id)
                    ->orWhere('bokun_id', $id)
                    ->orWhere('experience_id', $id);
            }
        });
    }

    public static function applyWeightedSearch(Builder $query, string $term): void
    {
        $term = trim($term);
        if ($term === '') {
            return;
        }

        self::applySearchTerm($query, $term, includeDescription: true);

        $like = '%'.$term.'%';
        $words = preg_split('/\s+/', mb_strtolower($term)) ?: [];
        $words = array_values(array_filter($words, fn ($word) => mb_strlen($word) >= 2));

        $bindings = [$term, $term.'%', $like, $like, $like, $like, $like];
        $scoreSql = '(
            (CASE WHEN title = ? THEN 120 ELSE 0 END) +
            (CASE WHEN title LIKE ? THEN 80 ELSE 0 END) +
            (CASE WHEN title LIKE ? THEN 50 ELSE 0 END) +
            (CASE WHEN location LIKE ? THEN 35 ELSE 0 END) +
            (CASE WHEN category LIKE ? THEN 25 ELSE 0 END) +
            (CASE WHEN description LIKE ? THEN 15 ELSE 0 END) +
            (CASE WHEN slug LIKE ? THEN 10 ELSE 0 END) +
            ROUND(COALESCE(avg_rating, 0) * 4) +
            (CASE WHEN is_featured = 1 THEN 8 ELSE 0 END) +
            LEAST(COALESCE(reviews_count, 0), 50)
        )';

        foreach ($words as $word) {
            $wordLike = '%'.$word.'%';
            $scoreSql .= ' + (CASE WHEN title LIKE ? THEN 12 ELSE 0 END)';
            $scoreSql .= ' + (CASE WHEN location LIKE ? THEN 8 ELSE 0 END)';
            $bindings[] = $wordLike;
            $bindings[] = $wordLike;
        }

        $query->selectRaw("tours.*, {$scoreSql} as relevance_score", $bindings);
        $query->orderByDesc('relevance_score');
    }

    public static function applyLocationFilter(Builder $query, string $location): void
    {
        $location = trim($location);
        if ($location === '') {
            return;
        }

        $needle = mb_strtolower($location);
        $like = '%'.$location.'%';

        $query->where(function (Builder $builder) use ($needle, $like) {
            $builder->where('location', 'like', $like)
                ->orWhereExists(function ($sub) use ($needle, $like) {
                    $sub->selectRaw('1')
                        ->from('bokun_tour_locations as btl')
                        ->whereColumn('btl.tour_id', 'tours.id')
                        ->where('btl.is_active', true)
                        ->where(function ($type) {
                            $type->where('btl.place_type', 'pickup')
                                ->orWhereNull('btl.place_type');
                        })
                        ->where(function ($loc) use ($needle, $like) {
                            $loc->whereRaw('LOWER(btl.location) = ?', [$needle])
                                ->orWhere('btl.location', 'like', $like);
                        });
                });
        });
    }

    public static function applyDropoffLocationFilter(Builder $query, string $location): void
    {
        $location = trim($location);
        if ($location === '') {
            return;
        }

        $needle = mb_strtolower($location);
        $like = '%'.$location.'%';

        $query->where(function (Builder $builder) use ($needle, $like) {
            $builder->whereExists(function ($sub) use ($needle, $like) {
                $sub->selectRaw('1')
                    ->from('bokun_tour_locations as btl_drop')
                    ->whereColumn('btl_drop.tour_id', 'tours.id')
                    ->where('btl_drop.is_active', true)
                    ->where('btl_drop.place_type', 'dropoff')
                    ->where(function ($loc) use ($needle, $like) {
                        $loc->whereRaw('LOWER(btl_drop.location) = ?', [$needle])
                            ->orWhere('btl_drop.location', 'like', $like);
                    });
            })->orWhereExists(function ($sub) use ($needle, $like) {
                $sub->selectRaw('1')
                    ->from('bokun_tour_locations as btl_any')
                    ->whereColumn('btl_any.tour_id', 'tours.id')
                    ->where('btl_any.is_active', true)
                    ->whereNotExists(function ($dropCheck) {
                        $dropCheck->selectRaw('1')
                            ->from('bokun_tour_locations as btl_has_drop')
                            ->whereColumn('btl_has_drop.tour_id', 'tours.id')
                            ->where('btl_has_drop.place_type', 'dropoff')
                            ->where('btl_has_drop.is_active', true);
                    })
                    ->where(function ($loc) use ($needle, $like) {
                        $loc->whereRaw('LOWER(btl_any.location) = ?', [$needle])
                            ->orWhere('btl_any.location', 'like', $like);
                    });
            });
        });
    }

    public static function applyAvailableDateFilter(Builder $query, string $date): void
    {
        $date = trim($date);
        if ($date === '' || ! preg_match('/^\d{4}-\d{2}-\d{2}/', $date, $matches)) {
            return;
        }

        $day = $matches[0];

        if (! BokunPublicBookingHorizon::isBookableDay($day)) {
            $query->whereRaw('1 = 0');

            return;
        }

        $query->whereExists(function ($sub) use ($day) {
            $sub->selectRaw('1')
                ->from('bokun_tour_available_dates as btd')
                ->whereColumn('btd.tour_id', 'tours.id')
                ->where('btd.date', $day);
        });
    }

    public static function applyKindFilter(Builder $query, Request $request): Builder
    {
        $kind = Str::lower($request->string('kind', 'tour')->toString());

        if ($kind === 'all') {
            return $query;
        }

        if ($kind === 'transport') {
            return BokunTransferCategorySupport::scopeTransfersOnly($query);
        }

        return BokunTransferCategorySupport::scopeExcludeTransfers($query);
    }

    public static function applySort(Builder $query, Request $request): Builder
    {
        $sort = $request->string('sort')->toString();
        $dir = strtolower($request->string('dir')->toString()) === 'desc' ? 'desc' : 'asc';

        if ($request->filled('search') && $sort === '') {
            return $query;
        }

        if ($request->filled('search')) {
            $query->orderByDesc('relevance_score');
        }

        return match ($sort) {
            'price' => $query->orderByRaw('COALESCE(NULLIF(from_price, 0), base_price) '.$dir),
            'rating' => $query->orderBy('avg_rating', $dir)->orderByDesc('reviews_count'),
            'reviews' => $query->orderBy('reviews_count', $dir),
            'newest' => $query->orderBy('created_at', $dir),
            'relevance' => $request->filled('search')
                ? $query->orderByDesc('relevance_score')
                : $query->latest(),
            'title', '' => $query->orderBy('title', $dir),
            default => $query->orderBy('title', $dir),
        };
    }

    public static function facets(): array
    {
        $base = BokunTransferCategorySupport::scopeExcludeTransfers(self::baseQuery());

        $priceBounds = (clone $base)
            ->selectRaw('MIN(COALESCE(NULLIF(from_price, 0), NULLIF(base_price, 0))) as min_price, MAX(COALESCE(NULLIF(from_price, 0), NULLIF(base_price, 0))) as max_price')
            ->first();

        // Published tour destinations (excludes transfers — those use bokun_tour_locations pickup/dropoff).
        $locations = BokunTransferCategorySupport::scopeExcludeTransfers(self::baseQuery())
            ->whereNotNull('location')
            ->where('location', '!=', '')
            ->distinct()
            ->orderBy('location')
            ->pluck('location')
            ->values()
            ->all();

        $topDestinations = Tour::query()
            ->published()
            ->whereNotNull('location')
            ->where('location', '!=', '')
            ->selectRaw('location, COUNT(*) as tours_count')
            ->groupBy('location')
            ->orderByDesc('tours_count')
            ->orderBy('location')
            ->limit(5)
            ->pluck('location')
            ->values()
            ->all();

        $categories = (clone $base)
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->values()
            ->all();

        $durations = (clone $base)
            ->whereNotNull('duration')
            ->where('duration', '!=', '')
            ->distinct()
            ->orderBy('duration')
            ->pluck('duration')
            ->values()
            ->all();

        $topRated = (clone $base)
            ->orderByDesc('avg_rating')
            ->orderByDesc('reviews_count')
            ->limit(3)
            ->get();

        $transferBase = BokunTransferCategorySupport::scopeTransfersOnly(self::baseQuery());

        $transferLocations = TransferBookingFacetsSupport::locations();
        if ($transferLocations === []) {
            $transferLocations = (clone $transferBase)
                ->whereNotNull('location')
                ->where('location', '!=', '')
                ->distinct()
                ->orderBy('location')
                ->pluck('location')
                ->values()
                ->all();
        }

        $transferDurations = (clone $transferBase)
            ->whereNotNull('duration')
            ->where('duration', '!=', '')
            ->distinct()
            ->orderBy('duration')
            ->pluck('duration')
            ->values()
            ->all();

        return [
            'price' => [
                'min' => (int) (($priceBounds->min_price ?? 0) / 100),
                'max' => max((int) (($priceBounds->max_price ?? 0) / 100), 1),
            ],
            'locations' => $locations,
            'transfer_locations' => $transferLocations,
            'transfer_durations' => $transferDurations,
            'top_destinations' => $topDestinations,
            'categories' => $categories,
            'durations' => $durations,
            'duration_buckets' => collect(self::DURATION_BUCKETS)
                ->map(fn ($bucket, $key) => ['key' => $key, 'label' => $bucket['label']])
                ->values()
                ->all(),
            'top_rated' => $topRated,
        ];
    }
}
