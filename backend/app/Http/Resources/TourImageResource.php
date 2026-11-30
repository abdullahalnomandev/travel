<?php

namespace App\Http\Resources;

use App\Support\TourGalleryMedia;
use App\Support\TourImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TourImageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $type = $this->media_type ?: TourGalleryMedia::TYPE_IMAGE;
        $youtubeUrl = $this->youtube_url;
        $imageUrl = is_string($this->image) && $this->image !== ''
            ? TourImageStorage::url($this->image)
            : null;

        if ($type === TourGalleryMedia::TYPE_YOUTUBE && $youtubeUrl) {
            $imageUrl = TourGalleryMedia::youtubeThumbnailUrl($youtubeUrl) ?? $imageUrl;
        }

        return [
            'id' => $this->id,
            'media_type' => $type,
            'type' => $type,
            'image' => $imageUrl,
            'youtube_url' => $youtubeUrl,
            'alt' => $this->alt,
            'sort_order' => $this->sort_order,
        ];
    }
}
