<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorWithdrawalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->withdrawal_number,
            'amount' => round($this->amount / 100, 2),
            'fee' => round($this->fee / 100, 2),
            'net_amount' => round($this->net_amount / 100, 2),
            'currency' => $this->currency,
            'status' => $this->status_label,
            'payout_method' => $this->payout_method,
            'payout_details' => $this->payout_details,
            'vendor_note' => $this->vendor_note,
            'admin_note' => $this->admin_note,
            'date' => $this->created_at?->toIso8601String(),
            'processed_at' => $this->processed_at?->toIso8601String(),
        ];
    }
}
