<?php

namespace App\Support;

use App\Models\TourReview;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class AdminManagedTourReview
{
    /**
     * @return array<string, mixed>
     */
    public static function validate(Request $request, bool $creating): array
    {
        $rules = [
            'customer_name' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'customer_email' => ['nullable', 'string', 'email', 'max:255'],
            'rating' => [$creating ? 'required' : 'sometimes', 'integer', 'min:1', 'max:5'],
            'comment' => [$creating ? 'required' : 'sometimes', 'string', 'min:1', 'max:10000'],
            'reviewed_at' => ['nullable', 'date'],
            'source_name' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url', 'max:2048'],
            'source_logo' => ['nullable', 'string'],
            'customer_avatar' => ['nullable', 'string'],
            'status' => ['nullable', 'string', Rule::in(['published', 'hidden', 'Published', 'Hidden'])],
            'is_flagged' => ['nullable', 'boolean'],
        ];

        if ($creating) {
            $rules['tour_id'] = ['required', 'integer', 'exists:tours,id'];
        } else {
            $rules['tour_id'] = ['sometimes', 'integer', 'exists:tours,id'];
        }

        return $request->validate($rules);
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    public static function applyImages(array $validated, TourReview $review): array
    {
        if (array_key_exists('customer_avatar', $validated)) {
            $validated['customer_avatar'] = ReviewImageStorage::syncSingle(
                $validated['customer_avatar'],
                $review->customer_avatar,
                'review-avatars',
            );
        }

        if (array_key_exists('source_logo', $validated)) {
            $validated['source_logo'] = ReviewImageStorage::syncSingle(
                $validated['source_logo'],
                $review->source_logo,
                'review-source-logos',
            );
        }

        return $validated;
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    public static function normalizePayload(array $validated, bool $creating): array
    {
        if (isset($validated['status'])) {
            $validated['status'] = strtolower((string) $validated['status']);
        }

        if ($creating) {
            $validated['is_admin_managed'] = true;
            $validated['status'] = $validated['status'] ?? TourReview::STATUS_PUBLISHED;
            $validated['customer_email'] = $validated['customer_email'] ?? '';
        }

        return $validated;
    }
}
