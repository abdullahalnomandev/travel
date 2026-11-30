<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorCustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => md5($this->customer_email),
            'name' => $this->customer_name,
            'email' => $this->customer_email,
            'phone' => $this->customer_phone,
            'bookings' => (int) $this->bookings,
            'total_spent' => round((int) $this->total_spent / 100, 2),
            'last_booking_at' => $this->last_booking_at,
        ];
    }
}
