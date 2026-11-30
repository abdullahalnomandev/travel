<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminPaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->transaction_number,
            'order' => $this->order?->order_number,
            'customer' => $this->order?->customer_name,
            'email' => $this->order?->customer_email,
            'method' => $this->display_method,
            'amount' => round($this->amount / 100, 2),
            'currency' => $this->currency,
            'date' => ($this->paid_at ?? $this->created_at)?->format('Y-m-d'),
            'status' => $this->admin_status_label,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'refunded_at' => $this->refunded_at?->toIso8601String(),
            'receipt_url' => $this->receipt_url,
            'card_brand' => $this->card_brand,
            'card_last4' => $this->card_last4,
            'failure_message' => $this->failure_message,
        ];
    }

}
