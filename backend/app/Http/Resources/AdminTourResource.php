<?php

namespace App\Http\Resources;

use App\Support\TourImageStorage;
use App\Support\TourMapPoints;
use App\Support\TourProductDiscount;
use App\Support\TourPromotionalTag;
use App\Support\TourYoutubeUrls;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminTourResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $primaryOption = $this->relationLoaded('options')
            ? $this->options->first()
            : null;

        $priceCents = $this->lowestPriceCents();
        $adultCents = $this->adult_price ?: $priceCents;
        $childCents = $this->child_price ?: $adultCents;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'destination' => $this->location,
            'location' => $this->location,
            'location_description' => $this->location_description,
            'category' => $this->category,
            'category_id' => $this->category_id,
            'image' => TourImageStorage::url($this->image),
            'gallery' => TourImageResource::collection(
                $this->whenLoaded('images', fn () => $this->images, collect())
            ),
            'video_url' => $this->video_url,
            'youtube_urls' => TourYoutubeUrls::forApi($this->youtube_urls, $this->video_url),
            'price' => round($priceCents / 100, 2),
            'from_price' => round($priceCents / 100, 2),
            'sale_price' => round($this->discountedCents($priceCents) / 100, 2),
            'discount_type' => TourProductDiscount::isActive($this->resource) ? $this->discount_type : null,
            'discount_value' => TourProductDiscount::adminValue($this->resource),
            'adult_price' => round($adultCents / 100, 2),
            'child_price' => round($childCents / 100, 2),
            'base_price' => $this->base_price ?: $priceCents,
            'currency' => $this->currency,
            'duration' => $this->duration ?? $primaryOption?->duration,
            'max_guests' => $this->max_guests,
            'min_age' => $this->min_age ?? 0,
            'cancellation_time' => $this->cancellation_time ?? 24,
            'maxGuests' => $this->max_guests,
            'minAge' => $this->min_age ?? 0,
            'promotional_tag' => TourPromotionalTag::forApi($this->promo_ribbon_text, $this->promo_ribbon_color),
            'promo_ribbon_text' => $this->promo_ribbon_text,
            'promo_ribbon_color' => $this->promo_ribbon_color,
            'status' => $this->is_active ? 'Active' : 'Draft',
            'is_active' => (bool) $this->is_active,
            'is_published' => $this->isPublished(),
            'is_suspended' => $this->isSuspended(),
            'suspension_reason' => $this->suspension_reason,
            'suspended_at' => $this->suspended_at?->toIso8601String(),
            'from_bokun' => (bool) $this->from_bokun,
            'bokun_id' => $this->bokun_id,
            'bokun_account_id' => $this->bokun_account_id,
            'bokun_account_name' => $this->bokunAccount?->name,
            'experience_id' => $this->experience_id,
            'description' => $this->description,
            'tour_plan_intro' => $this->tour_plan_intro,
            'tour_plan' => $this->tour_plan ?? [],
            'map_points' => TourMapPoints::present($this->map_points),
            'highlights' => $this->highlights ?? [],
            'included_items' => $this->included_items ?? [],
            'available_dates' => $this->whenLoaded('availabilities', function () {
                return $this->availabilities->map(fn ($item) => $item->date->toDateString())->values()->all();
            }, []),
            'options_count' => $this->options_count ?? ($this->relationLoaded('options') ? $this->options->count() : 0),
            'created_at' => $this->created_at?->toDateString(),
        ];
    }
}
