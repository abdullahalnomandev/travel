<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminVendorWithdrawalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->wallet?->user;
        $profile = $user?->vendorProfile;
        $payoutDetails = $this->resolvedPayoutDetails();

        return [
            'id' => $this->withdrawal_number,
            'amount' => round($this->amount / 100, 2),
            'fee' => round($this->fee / 100, 2),
            'net_amount' => round($this->net_amount / 100, 2),
            'currency' => $this->currency,
            'status' => $this->status_label,
            'status_key' => $this->status,
            'payout_method' => $this->payout_method,
            'payout_details' => $payoutDetails,
            'account_holder' => $payoutDetails['account_holder'] ?? null,
            'vendor_note' => $this->vendor_note,
            'admin_note' => $this->admin_note,
            'date' => $this->created_at?->toIso8601String(),
            'processed_at' => $this->processed_at?->toIso8601String(),
            'vendor' => [
                'id' => $user?->id,
                'name' => $user?->name,
                'email' => $user?->email,
                'business_name' => $profile?->business_name ?? $profile?->display_name,
            ],
        ];
    }

    private function resolvedPayoutDetails(): array
    {
        $snapshot = $this->payout_details ?? [];
        $wallet = $this->wallet;

        return [
            'bank_name' => $snapshot['bank_name'] ?? $wallet?->bank_name,
            'account_holder' => $snapshot['account_holder'] ?? $wallet?->account_holder,
            'account_number_masked' => $snapshot['account_number_masked'] ?? $wallet?->maskedAccountNumber(),
            'routing_number' => $snapshot['routing_number'] ?? $wallet?->routing_number,
            'swift_code' => $snapshot['swift_code'] ?? $wallet?->swift_code,
        ];
    }
}
