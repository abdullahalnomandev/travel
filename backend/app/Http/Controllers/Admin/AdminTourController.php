<?php

namespace App\Http\Controllers\Admin;


use App\Http\Controllers\Controller;
use App\Support\Pagination;
use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Resources\AdminTourResource;
use App\Models\ActivityLog;
use App\Models\Tour;
use App\Models\TourImage;
use App\Models\BokunSetting;
use App\Services\Bokun\BokunException;
use App\Services\Bokun\BokunTourSyncService;
use App\Services\Tours\TourLifecycleService;
use App\Models\TourTimelineEvent;
use App\Support\TourGalleryMedia;
use App\Support\TourImageStorage;
use App\Support\TourMapPoints;
use App\Support\TourProductDiscount;
use App\Support\TourPromotionalTag;
use App\Support\TourYoutubeUrls;
use App\Support\TourSearchSupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminTourController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly BokunTourSyncService $bokunSync,
        private readonly TourLifecycleService $lifecycle,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $status = $request->string('status')->toString();

        $tours = Tour::query()
            ->with([
                'options' => fn ($query) => $query->orderBy('id'),
                'bokunAccount:id,name',
            ])
            ->withCount('options')
            ->when($request->filled('search'), function ($query) use ($request) {
                TourSearchSupport::applySearchTerm(
                    $query,
                    $request->string('search')->toString(),
                );
            })
            ->when($request->filled('category') && $request->string('category')->toString() !== 'All Categories', function ($query) use ($request) {
                $query->where('category', $request->string('category')->toString());
            })
            ->when($status === 'Active', fn ($query) => $query->published())
            ->when($status === 'Draft', fn ($query) => $query->where('is_active', false)->whereNull('suspended_at'))
            ->when($status === 'Suspended', fn ($query) => $query->whereNotNull('suspended_at'))
            ->when($request->filled('kind'), fn ($query) => TourSearchSupport::applyKindFilter($query, $request))
            ->latest()
            ->paginate(Pagination::perPage($request));

        return AdminTourResource::collection($tours)->additional([
            'categories' => Tour::distinctCategories(),
            'status_summary' => $this->lifecycle->statusCounts(),
        ]);
    }

    public function store(): JsonResponse
    {
        return response()->json([
            'message' => 'Tours cannot be created here. Import them from Bókun, then edit.',
        ], 403);
    }

    public function show(Tour $tour): AdminTourResource
    {
        $tour->load([
            'options' => fn ($query) => $query->orderBy('id'),
            'images',
            'availabilities',
        ]);
        $tour->loadCount('options');

        return new AdminTourResource($tour);
    }

    public function update(Request $request, Tour $tour): JsonResponse
    {
        $data = $this->validatedTourData($request, $tour);
        $attributes = $this->tourAttributes($data, $tour);

        if ($tour->from_bokun) {
            unset(
                $attributes['base_price'],
                $attributes['from_price'],
                $attributes['adult_price'],
                $attributes['child_price'],
                $attributes['duration'],
                $attributes['max_guests'],
                $attributes['location'],
                $attributes['location_description'],
                $attributes['category'],
                $attributes['category_id'],
            );
        }

        $tour->update([
            ...$attributes,
            'image' => TourImageStorage::store($data['image'] ?? null, $tour->image),
        ]);

        if ($tour->from_bokun) {
            $isActive = ($data['status'] ?? 'Draft') === 'Active';
            $tour->options()->update(['is_active' => $isActive]);
        } else {
            $this->syncPrimaryOption($tour->fresh(), $data);
            $this->syncAvailabilities($tour, $data['available_dates'] ?? []);
        }
        $this->syncGalleryImages($tour, $data['gallery'] ?? []);
        $this->syncTourYoutubeFromGallery($tour->fresh());

        $tour = $tour->fresh();
        $tour->load(['options', 'images', 'availabilities']);
        $tour->loadCount('options');

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_TOURS,
            ActivityLog::ACTION_UPDATED,
            "Edited tour \"{$tour->title}\"",
            $request,
            ['tour_id' => $tour->id, 'title' => $tour->title],
            Tour::class,
            $tour->id,
        );

        return response()->json([
            'message' => 'Tour updated successfully.',
            'tour' => new AdminTourResource($tour),
        ]);
    }

    public function destroy(Tour $tour): JsonResponse
    {
        $orderCount = $tour->orders()->count();
        if ($orderCount > 0) {
            return response()->json([
                'message' => "This tour has {$orderCount} order(s) and cannot be deleted. Unpublish it instead, or delete test orders from Admin → Orders first.",
            ], 422);
        }

        TourImageStorage::delete($tour->image);

        foreach ($tour->images as $image) {
            TourImageStorage::delete($image->image);
        }

        $title = $tour->title;
        $tourId = $tour->id;

        try {
            $tour->delete();
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'This tour could not be deleted. It may still be linked to orders or other records.',
            ], 422);
        }

        $this->activityLog()->log(
            request()->user(),
            ActivityLog::MODULE_TOURS,
            ActivityLog::ACTION_DELETED,
            "Removed tour \"{$title}\"",
            request(),
            ['tour_id' => $tourId, 'title' => $title],
            Tour::class,
            $tourId,
        );

        return response()->json([
            'message' => 'Tour deleted successfully.',
        ]);
    }

    public function toggleStatus(Tour $tour): JsonResponse
    {
        $tour->update([
            'is_active' => ! $tour->is_active,
        ]);

        $tour->options()->update([
            'is_active' => $tour->is_active,
        ]);

        $tour->load(['options', 'images', 'availabilities']);
        $tour->loadCount('options');

        return response()->json([
            'message' => 'Tour status updated successfully.',
            'tour' => new AdminTourResource($tour),
        ]);
    }

    public function bulkUpdateStatus(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'distinct', 'exists:tours,id'],
            'is_active' => ['required', 'boolean'],
        ]);

        $tours = Tour::query()
            ->whereIn('id', $validated['ids'])
            ->get();

        $active = (bool) $validated['is_active'];

        foreach ($tours as $tour) {
            $tour->update(['is_active' => $active]);
            $tour->options()->update(['is_active' => $active]);
        }

        $label = $active ? 'published' : 'moved to draft';

        return response()->json([
            'message' => $tours->count() === 1
                ? "1 tour {$label}."
                : "{$tours->count()} tours {$label}.",
            'updated' => $tours->count(),
            'is_active' => $active,
        ]);
    }

    public function previewBokunResync(Tour $tour): JsonResponse
    {
        try {
            $changes = $this->bokunSync->previewTourResync($tour);
        } catch (BokunException $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to load Bókun changes.',
            ], $e->status >= 400 ? $e->status : 422);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to load Bókun changes.',
            ], 422);
        }

        return response()->json([
            'data' => [
                'tour_id' => $tour->id,
                'title' => $tour->title,
                'changes' => $changes,
            ],
        ]);
    }

    public function applyBokunResync(Request $request, Tour $tour): JsonResponse
    {
        $validated = $request->validate([
            'fields' => ['required', 'array', 'min:1'],
            'fields.*' => ['string'],
        ]);

        try {
            $tour = $this->bokunSync->applyTourResync($tour, $validated['fields'], $request->user());
        } catch (BokunException $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to apply Bókun changes.',
            ], $e->status >= 400 ? $e->status : 422);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to apply Bókun changes.',
            ], 422);
        }

        $tour->load(['options', 'images', 'availabilities']);
        $tour->loadCount('options');

        return response()->json([
            'message' => 'Selected Bókun changes were applied.',
            'tour' => new AdminTourResource($tour),
        ]);
    }

    public function suspend(Request $request, Tour $tour): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required_without:message', 'nullable', 'string', 'min:3', 'max:2000'],
            'message' => ['required_without:reason', 'nullable', 'string', 'min:3', 'max:2000'],
        ]);

        $tour->update([
            'is_active' => false,
            'suspended_at' => now(),
            'suspended_by' => $request->user()->id,
            'suspension_reason' => (string) ($validated['reason'] ?? $validated['message'] ?? ''),
        ]);

        return $this->tourResponse($tour, 'Tour suspended.');
    }

    public function reinstate(Request $request, Tour $tour): JsonResponse
    {
        $tour->update([
            'is_active' => true,
            'suspended_at' => null,
            'suspended_by' => null,
            'suspension_reason' => null,
        ]);

        return $this->tourResponse($tour, 'Tour re-enabled.');
    }

    public function newlySynced(Request $request): JsonResponse
    {
        $settings = BokunSetting::singleton();
        $ids = array_values(array_filter(array_map('intval', $settings->last_sync_new_tour_ids ?? [])));

        $tours = $ids === []
            ? collect()
            : Tour::query()
                ->whereIn('id', $ids)
                ->with(['options' => fn ($query) => $query->orderBy('id')])
                ->withCount('options')
                ->orderBy('title')
                ->get();

        return response()->json([
            'data' => AdminTourResource::collection($tours)->resolve($request),
            'meta' => [
                'new_count' => $tours->count(),
                'last_sync_created' => (int) ($settings->last_sync_created ?? 0),
                'last_sync_updated' => (int) ($settings->last_sync_updated ?? 0),
                'last_synced_at' => $settings->last_synced_at?->toIso8601String(),
            ],
        ]);
    }

    public function dismissNewlySynced(): JsonResponse
    {
        BokunSetting::singleton()->update(['last_sync_new_tour_ids' => null]);

        return response()->json(['message' => 'Dismissed.']);
    }

    public function timeline(Tour $tour): JsonResponse
    {
        return response()->json([
            'data' => $this->lifecycle->payload($tour),
        ]);
    }

    private function tourResponse(Tour $tour, string $message): JsonResponse
    {
        $tour = $tour->fresh();
        $tour->load(['options', 'images', 'availabilities']);
        $tour->loadCount('options');

        return response()->json([
            'message' => $message,
            'tour' => new AdminTourResource($tour),
        ]);
    }

    private function validatedTourData(Request $request, ?Tour $tour = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'destination' => [$tour?->from_bokun ? 'nullable' : 'required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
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
            ...TourPromotionalTag::validationRules(),
            ...TourProductDiscount::validationRules(),
        ]);
    }

    private function tourAttributes(array $data, ?Tour $tour = null): array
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

        $promo = TourPromotionalTag::fromRequest($data);
        $discount = TourProductDiscount::fromRequest([
            ...$data,
            'discount_type' => $data['discount_type'] ?? $data['discountType'] ?? null,
            'discount_value' => $data['discount_value'] ?? $data['discountValue'] ?? null,
        ], $tour);

        return [
            'title' => $data['title'],
            'slug' => $this->uniqueSlug($data['title'], $tour?->id),
            'location' => $data['destination'] ?? $tour?->location,
            'location_description' => $data['location_description'] ?? $tour?->location_description,
            'category' => $data['category'] ?? $tour?->category,
            'duration' => $data['duration'] ?? $tour?->duration,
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
            'promo_ribbon_text' => $promo['text'] !== '' ? $promo['text'] : null,
            'promo_ribbon_color' => $promo['text'] !== '' ? $promo['color'] : null,
            'discount_type' => $discount['discount_type'],
            'discount_value' => $discount['discount_value'],
        ];
    }

    private function priceToCents(float|int|string $price): int
    {
        return (int) round(((float) $price) * 100);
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

    private function syncPrimaryOption(Tour $tour, array $data): void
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

    private function syncGalleryImages(Tour $tour, array $gallery): void
    {
        $existing = $tour->images()->get()->keyBy('id');
        $keptIds = [];
        $items = TourGalleryMedia::normalizeGallery($gallery);

        foreach ($items as $index => $item) {
            $type = $item['type'];
            $id = $item['id'];

            if ($id && $existing->has($id)) {
                $record = $existing->get($id);
                $payload = [
                    'media_type' => $type,
                    'sort_order' => $index,
                    'alt' => $item['alt'] ?? $record->alt,
                ];

                if ($type === TourGalleryMedia::TYPE_YOUTUBE) {
                    $payload['youtube_url'] = $item['youtube_url'];
                    $payload['image'] = '';
                } else {
                    $imageValue = $item['image'];
                    if ($imageValue) {
                        $stored = TourImageStorage::store($imageValue, $record->image);
                        if ($stored) {
                            $payload['image'] = $stored;
                        }
                    }
                    $payload['youtube_url'] = null;
                    $payload['media_type'] = TourGalleryMedia::TYPE_IMAGE;
                }

                $record->update($payload);
                $keptIds[] = $record->id;

                continue;
            }

            if ($type === TourGalleryMedia::TYPE_YOUTUBE) {
                $created = $tour->images()->create([
                    'media_type' => TourGalleryMedia::TYPE_YOUTUBE,
                    'youtube_url' => $item['youtube_url'],
                    'image' => '',
                    'alt' => $item['alt'],
                    'sort_order' => $index,
                ]);
                $keptIds[] = $created->id;

                continue;
            }

            $storedPath = TourImageStorage::store($item['image']);
            if (! $storedPath) {
                continue;
            }

            $created = $tour->images()->create([
                'media_type' => TourGalleryMedia::TYPE_IMAGE,
                'image' => $storedPath,
                'youtube_url' => null,
                'alt' => $item['alt'],
                'sort_order' => $index,
            ]);

            $keptIds[] = $created->id;
        }

        $tour->images()->whereNotIn('id', $keptIds)->get()->each(function (TourImage $image) {
            if ($image->image) {
                TourImageStorage::delete($image->image);
            }
            $image->delete();
        });
    }

    private function syncTourYoutubeFromGallery(Tour $tour): void
    {
        $tour->load(['images' => fn ($q) => $q->orderBy('sort_order')->orderBy('id')]);

        $rows = $tour->images->map(fn (TourImage $img) => [
            'media_type' => $img->media_type,
            'youtube_url' => $img->youtube_url,
        ])->all();

        $urls = TourGalleryMedia::youtubeUrlsFromGalleryRows($rows);
        $normalized = TourYoutubeUrls::normalize($urls, null);

        $tour->update([
            'youtube_urls' => $normalized,
            'video_url' => $normalized[0] ?? null,
        ]);
    }

    private function syncAvailabilities(Tour $tour, array $dates): void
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
}
