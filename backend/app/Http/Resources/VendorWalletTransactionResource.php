<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorWalletTransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'category' => $this->category,
            'category_label' => $this->categoryLabel(),
            'status' => $this->status,
            'amount' => round($this->amount / 100, 2),
            'balance_after' => round($this->balance_after / 100, 2),
            'currency' => $this->currency,
            'description' => $this->description,
            'metadata' => $this->metadata,
            'date' => $this->created_at?->toIso8601String(),
        ];
    }
}
