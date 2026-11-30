<?php

namespace App\Http\Resources;

use App\Support\ReviewImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminTourReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $displayDate = $this->resource->displayDate();

        return [
            'id' => $this->id,
            'tour_id' => $this->tour_id,
            'customer' => $this->customer_name,
            'customer_name' => $this->customer_name,
            'email' => $this->customer_email,
            'customer_email' => $this->customer_email,
            'customer_avatar' => ReviewImageStorage::urlPath($this->customer_avatar),
            'customer_avatar_path' => $this->customer_avatar,
            'tour' => $this->whenLoaded('tour', fn () => $this->tour->title),
            'rating' => $this->rating,
            'date' => $displayDate?->toDateString(),
            'reviewed_at' => $this->reviewed_at?->toDateString(),
            'status' => $this->resource->adminVisibilityLabel(),
            'is_visible' => $this->resource->isPublished(),
            'comment' => $this->comment,
            'flagged' => (bool) $this->is_flagged,
            'is_admin_managed' => (bool) $this->is_admin_managed,
            'source_name' => $this->source_name,
            'source_url' => $this->source_url,
            'source_logo' => ReviewImageStorage::urlPath($this->source_logo),
            'source_logo_path' => $this->source_logo,
            'vendor_response' => $this->vendor_response,
            'vendor_responded_at' => $this->vendor_responded_at?->toDateString(),
        ];
    }
}
