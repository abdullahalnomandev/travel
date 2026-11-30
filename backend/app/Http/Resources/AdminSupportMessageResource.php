<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminSupportMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'customer' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'subject' => $this->subject,
            'message' => $this->message,
            'status' => $this->status_label,
            'unread' => ! $this->is_read,
            'createdAt' => $this->created_at?->toIso8601String(),
            'reply' => $this->admin_reply ? [
                'text' => $this->admin_reply,
                'time' => $this->replied_at?->toIso8601String(),
            ] : null,
        ];
    }
}
