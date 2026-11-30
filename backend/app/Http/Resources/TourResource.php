<?php

namespace App\Http\Resources;

use App\Support\CheckoutCurrency;
use App\Support\TourProductDiscount;
use App\Support\TourPromotionalTag;
use App\Support\TourYoutubeUrls;
use App\Support\TourImageStorage;
use App\Support\TourMapPoints;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TourResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $originalCents = $this->lowestPriceCents();
        $priceCents = $this->discountedCents($originalCents);
        $originalAdultCents = $this->adult_price ?: $originalCents;
        $originalChildCents = $this->child_price ?: $originalAdultCents;

        $gallery = $this->whenLoaded('images', function () {
            return TourImageResource::collection($this->images);
        }, collect());

        $galleryResolved = $gallery instanceof \Illuminate\Http\Resources\Json\AnonymousResourceCollection
            ? $gallery->resolve()
            : ($gallery['data'] ?? []);

        $images = collect($galleryResolved)
            ->filter(fn ($row) => ($row['media_type'] ?? $row['type'] ?? 'image') === 'image')
            ->pluck('image')
            ->filter()
            ->values()
            ->all();

        if ($this->image) {
            $cover = TourImageStorage::url($this->image);
            if (! in_array($cover, $images, true)) {
                array_unshift($images, $cover);
            }
        }

        $availableDates = $this->whenLoaded('activeAvailabilities', function () {
            return $this->activeAvailabilities
                ->pluck('date')
                ->map(fn ($date) => $date->toDateString())
                ->values()
                ->all();
        }, []);

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'location' => $this->location,
            'location_description' => $this->location_description,
            'category' => $this->category,
            'category_id' => $this->category_id,
            'description' => $this->description,
            'tour_plan_intro' => $this->tour_plan_intro,
            'tour_plan' => $this->tour_plan ?? [],
            'map_points' => TourMapPoints::present($this->map_points),
            'highlights' => $this->highlights ?? [],
            'included_items' => $this->included_items ?? [],
            'image' => TourImageStorage::url($this->image),
            'images' => $images,
            'gallery' => $galleryResolved,
            'video_url' => $this->video_url,
            'youtube_urls' => TourYoutubeUrls::forApi($this->youtube_urls, $this->video_url),
            'price' => round($priceCents / 100, 2),
            'from_price' => round($priceCents / 100, 2),
            'original_price' => round($originalCents / 100, 2),
            'adult_price' => round($originalAdultCents / 100, 2),
            'child_price' => round($originalChildCents / 100, 2),
            'original_adult_price' => round($originalAdultCents / 100, 2),
            'original_child_price' => round($originalChildCents / 100, 2),
            'base_price' => (int) ($this->base_price ?: $originalCents),
            'discount' => TourProductDiscount::forApi($this->resource, $originalCents),
            'currency' => CheckoutCurrency::code(),
            'duration' => $this->duration ?? $this->options->first()?->duration,
            'cancellation_time' => $this->cancellation_time ?? 24,
            'max_guests' => $this->max_guests,
            'min_age' => $this->min_age ?? 0,
            'rating' => (int) round($this->avg_rating ?? 0),
            'avg_rating' => (float) ($this->avg_rating ?? 0),
            'reviews' => (int) ($this->reviews_count ?? 0),
            'reviews_count' => (int) ($this->reviews_count ?? 0),
            'featured' => (bool) $this->is_featured,
            'is_featured' => (bool) $this->is_featured,
            'promotional_tag' => TourPromotionalTag::forApi($this->promo_ribbon_text, $this->promo_ribbon_color),
            'from_bokun' => (bool) $this->from_bokun,
            'pricing_categories' => $pricingCategories = $this->publicPricingCategories(),
            'default_pricing_category_id' => $this->defaultPricingCategoryId(),
            'default_pricing_category' => collect($pricingCategories)
                ->first(fn (array $row) => ! empty($row['defaultCategory'])),
            'bokun_id' => $this->bokun_id,
            'experience_id' => $this->experience_id,
            'bokun_booking_type' => $this->bokun_booking_type,
            'available_dates' => $availableDates,
            'available_date' => $availableDates[0] ?? $this->updated_at?->toDateString(),
            'options' => $this->when(
                $this->relationLoaded('activeOptions'),
                fn () => $this->activeOptions->map(fn ($option) => [
                    'id' => $option->id,
                    'name' => $option->name,
                    'description' => $option->description,
                    'duration' => $option->duration,
                    'price' => (int) $option->price,
                    'original_price' => (int) $option->price,
                    'currency' => CheckoutCurrency::code(),
                    'bokun_rate_id' => $option->bokun_rate_id,
                    'bokun_start_time_ids' => $option->bokun_start_time_ids ?? [],
                    'bokun_pricing_category_ids' => $option->bokun_pricing_category_ids ?? [],
                    'min_per_booking' => $option->minGuests(),
                    'max_per_booking' => $option->maxGuests(),
                ])
            ),
        ];
    }
}
