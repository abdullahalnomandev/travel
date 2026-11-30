<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorSettlementInvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $vendor = $this->vendor;
        $profile = $vendor?->vendorProfile;
        $includeVendor = $request->user()?->role === 'admin';

        return [
            'id' => $this->invoice_number,
            'invoice_number' => $this->invoice_number,
            'period' => $this->periodLabel(),
            'period_year' => $this->period_year,
            'period_month' => $this->period_month,
            'status' => $this->status_label,
            'status_key' => $this->status,
            'currency' => $this->currency,
            'credit_total' => round($this->credit_total / 100, 2),
            'debit_total' => round($this->debit_total / 100, 2),
            'net_amount' => round($this->net_amount / 100, 2),
            'admin_note' => $this->admin_note,
            'payout_details' => $this->payout_details,
            'date' => $this->created_at?->toIso8601String(),
            'processed_at' => $this->processed_at?->toIso8601String(),
            'lines' => VendorSettlementInvoiceLineResource::collection($this->whenLoaded('lines')),
            'vendor' => $this->when($includeVendor, fn () => [
                'id' => $vendor?->id,
                'code' => $vendor ? 'V-'.$vendor->id : null,
                'name' => $vendor?->name,
                'email' => $vendor?->email,
                'phone' => $vendor?->phone,
                'business_name' => $profile?->business_name ?? $profile?->display_name,
                'business_phone' => $profile?->business_phone,
            ]),
        ];
    }
}
