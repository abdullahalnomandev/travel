<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Tour;
use App\Models\TourImage;
use App\Support\TourGalleryMedia;
use App\Support\TourImageStorage;
use App\Support\TourMapPoints;
use App\Support\TourProductDiscount;
use App\Support\TourYoutubeUrls;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TourManagementService
{
    public function validatedTourData(Request $request, ?Tour $tour = null, ?int $vendorId = null): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'destination' => [$tour?->from_bokun ? 'nullable' : 'required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer'],
            'image' => ['nullable', 'string'],
            'gallery' => ['nullable', 'array'],
            'gallery.*' => ['nullable'],
            ...TourGalleryMedia::validationRules(),
            ...TourYoutubeUrls::validationRules(),
            'price' => ['required', 'numeric', 'min:0'],
            'adult_price' => ['nullable', 'numeric', 'min:0'],
            'child_price' => ['nullable', 'numeric', 'min:0'],
            'duration' => ['nullable', 'string', 'max:100'],
            'max_guests' => ['nullable', 'integer', 'min:1'],
            'min_age' => ['nullable', 'integer', 'min:0'],
            'cancellation_time' => ['nullable', 'integer', 'min:0'],
            'status' => ['nullable', 'string', Rule::in(['Active', 'Draft'])],
            'description' => ['nullable', 'string'],
            'location_description' => ['nullable', 'string'],
            'tour_plan_intro' => ['nullable', 'string'],
            'tour_plan' => ['nullable', 'array'],
            'tour_plan.*.title' => ['nullable', 'string', 'max:255'],
            'tour_plan.*.details' => ['nullable', 'string'],
            'highlights' => ['nullable', 'array'],
            'highlights.*' => ['string', 'max:5000'],
            'included_items' => ['nullable', 'array'],
            'included_items.*.text' => ['nullable', 'string', 'max:5000'],
            'included_items.*.included' => ['nullable', 'boolean'],
            'available_dates' => ['nullable', 'array'],
            'available_dates.*' => ['date'],
            'currency' => ['nullable', 'string', 'size:3'],
            ...TourMapPoints::rules(),
            ...TourProductDiscount::validationRules(),
        ]);

        if ($vendorId !== null && ! ($tour?->from_bokun)) {
            $this->attachVendorCategory($data, $vendorId);
        }

        return $data;
    }

    public function tourAttributes(array $data, ?int $vendorId = null, ?Tour $tour = null): array
    {
        $priceCents = $this->priceToCents($data['price']);
        $adultCents = array_key_exists('adult_price', $data)
            ? $this->priceToCents($data['adult_price'])
            : ($tour?->adult_price ?? $priceCents);
        $childCents = array_key_exists('child_price', $data)
            ? $this->priceToCents($data['child_price'])
            : $tour?->child_price;
        $fromCandidates = array_values(array_filter(
            [$priceCents, $adultCents, $childCents],
            fn ($value) => (int) $value > 0
        ));

        return [
            'vendor_id' => $vendorId,
            'title' => $data['title'],
            'slug' => $this->uniqueSlug($data['title'], $tour?->id),
            'location' => $data['destination'],
            'location_description' => $data['location_description'] ?? null,
            'category' => $data['category'] ?? null,
            'category_id' => $data['category_id'] ?? null,
            'duration' => $data['duration'] ?? null,
            'max_guests' => $data['max_guests'] ?? $tour?->max_guests,
            'min_age' => $data['min_age'] ?? $tour?->min_age ?? 0,
            'cancellation_time' => $data['cancellation_time'] ?? $tour?->cancellation_time ?? 24,
            'description' => $data['description'] ?? null,
            'tour_plan_intro' => $data['tour_plan_intro'] ?? null,
            'tour_plan' => $data['tour_plan'] ?? [],
            'map_points' => TourMapPoints::normalize($data['map_points'] ?? null, $tour),
            'highlights' => $data['highlights'] ?? [],
            'included_items' => $data['included_items'] ?? [],
            'youtube_urls' => ($urls = TourYoutubeUrls::normalize(
                $data['youtube_urls'] ?? null,
                $data['video_url'] ?? $tour?->video_url,
            )),
            'video_url' => $urls[0] ?? null,
            'image' => TourImageStorage::store($data['image'] ?? null, $tour?->image),
            'base_price' => $priceCents,
            'from_price' => $fromCandidates !== [] ? min($fromCandidates) : 0,
            'adult_price' => $adultCents,
            'child_price' => $childCents,
            'currency' => $data['currency'] ?? $tour?->currency ?? 'USD',
            'is_active' => ($data['status'] ?? 'Draft') === 'Active',
            'approval_status' => Tour::approvalStatusForWrite($vendorId, $tour),
            ...TourProductDiscount::fromRequest($data, $tour),
        ];
    }

    public function syncPrimaryOption(Tour $tour, array $data): void
    {
        $isActive = ($data['status'] ?? 'Draft') === 'Active';
        $priceCents = $this->priceToCents($data['adult_price'] ?? $data['price']);

        $optionData = [
            'name' => $data['title'].' Package',
            'description' => $data['description'] ?? null,
            'duration' => $data['duration'] ?? null,
            'price' => $priceCents,
            'currency' => $data['currency'] ?? $tour->currency ?? 'USD',
            'is_active' => $isActive,
        ];

        $option = $tour->options()->orderBy('id')->first();

        if ($option) {
            $option->update($optionData);
        } else {
            $tour->options()->create($optionData);
        }
    }

    public function syncGalleryImages(Tour $tour, array $gallery): void
    {
        $existing = $tour->images()->get()->keyBy('id');
        $keptIds = [];

        foreach (array_values($gallery) as $index => $item) {
            if (! $item) {
                continue;
            }

            if (is_array($item) && isset($item['id']) && $existing->has($item['id'])) {
                $record = $existing->get($item['id']);
                $record->update([
                    'sort_order' => $index,
                    'alt' => $item['alt'] ?? $record->alt,
                ]);
                $keptIds[] = $record->id;

                continue;
            }

            $imageValue = is_array($item) ? ($item['image'] ?? null) : $item;
            if (! $imageValue) {
                continue;
            }

            $storedPath = TourImageStorage::store($imageValue);
            if (! $storedPath) {
                continue;
            }

            $created = $tour->images()->create([
                'image' => $storedPath,
                'alt' => is_array($item) ? ($item['alt'] ?? null) : null,
                'sort_order' => $index,
            ]);

            $keptIds[] = $created->id;
        }

        $tour->images()->whereNotIn('id', $keptIds)->get()->each(function (TourImage $image) {
            TourImageStorage::delete($image->image);
            $image->delete();
        });
    }

    public function syncAvailabilities(Tour $tour, array $dates): void
    {
        $normalized = collect($dates)
            ->filter()
            ->map(fn ($date) => date('Y-m-d', strtotime((string) $date)))
            ->unique()
            ->values();

        $tour->availabilities()->whereNotIn('date', $normalized)->delete();

        foreach ($normalized as $date) {
            $tour->availabilities()->updateOrCreate(
                ['date' => $date],
                ['is_active' => true]
            );
        }
    }

    public function deleteTourImages(Tour $tour): void
    {
        TourImageStorage::delete($tour->image);

        foreach ($tour->images as $image) {
            TourImageStorage::delete($image->image);
        }
    }

    public function loadTourRelations(Tour $tour): Tour
    {
        $tour->load(['options' => fn ($query) => $query->orderBy('id'), 'images', 'availabilities']);
        $tour->loadCount('options');

        return $tour;
    }

    private function priceToCents(float|int|string $price): int
    {
        return (int) round(((float) $price) * 100);
    }

    private function attachVendorCategory(array &$data, int $vendorId): void
    {
        $categoryId = isset($data['category_id']) ? (int) $data['category_id'] : 0;

        if ($categoryId < 1) {
            throw ValidationException::withMessages([
                'category_id' => 'Select a category.',
            ]);
        }

        $category = Category::query()
            ->forVendor($vendorId)
            ->find($categoryId);

        if (! $category) {
            throw ValidationException::withMessages([
                'category_id' => 'Select a valid category.',
            ]);
        }

        $data['category_id'] = $category->id;
        $data['category'] = $category->name;
    }

    private function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($title);
        $slug = $baseSlug;
        $counter = 1;

        while (
            Tour::query()
                ->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))
                ->where('slug', $slug)
                ->exists()
        ) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
