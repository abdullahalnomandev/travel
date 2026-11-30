<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BlogCommentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,
            'name' => $this->user?->name,
            'email' => $this->user?->email,
            'is_admin_reply' => (bool) $this->is_admin_reply,
            'parent_id' => $this->parent_id,
            'post' => $this->whenLoaded('post', fn () => [
                'id' => $this->post->id,
                'title' => $this->post->title,
                'slug' => $this->post->slug,
            ]),
            'replies' => BlogCommentResource::collection($this->whenLoaded('replies')),
            'date' => $this->created_at?->toDateString(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
