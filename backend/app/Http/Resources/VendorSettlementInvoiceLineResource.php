<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorSettlementInvoiceLineResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'kind' => $this->kind,
            'entry_type' => $this->entry_type,
            'amount' => round($this->amount / 100, 2),
            'description' => $this->description,
            'metadata' => $this->metadata ?? [],
        ];
    }
}
