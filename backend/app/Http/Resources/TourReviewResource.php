<?php

namespace App\Http\Resources;

use App\Support\ReviewImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TourReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $displayDate = $this->resource->displayDate();

        return [
            'id' => $this->id,
            'tour_id' => $this->tour_id,
            'name' => $this->customer_name,
            'customer_name' => $this->customer_name,
            'customer_avatar' => ReviewImageStorage::urlPath($this->customer_avatar),
            'country' => $this->country,
            'rating' => $this->rating,
            'scores' => $this->scores ?? [],
            'comment' => $this->comment,
            'text' => $this->comment,
            'images' => ReviewImageStorage::urls($this->images),
            'status' => ucfirst($this->status),
            'is_flagged' => (bool) $this->is_flagged,
            'date' => $displayDate?->format('F j, Y'),
            'created_at' => $this->created_at?->toDateString(),
            'reviewed_at' => $this->reviewed_at?->toDateString(),
            'source_name' => $this->source_name,
            'source_url' => $this->source_url,
            'source_logo' => ReviewImageStorage::urlPath($this->source_logo),
            'verified_booking' => (bool) $this->order_id,
            'vendor_response' => $this->vendor_response,
            'vendor_responded_at' => $this->vendor_responded_at?->format('F j, Y'),
        ];
    }
}
