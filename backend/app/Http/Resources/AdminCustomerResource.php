<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminCustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource['id'],
            'user_id' => $this->resource['user_id'],
            'is_guest' => $this->resource['is_guest'],
            'role' => $this->resource['role'],
            'roleLabel' => $this->resource['roleLabel'],
            'name' => $this->resource['name'],
            'email' => $this->resource['email'],
            'phone' => $this->resource['phone'],
            'location' => $this->resource['location'],
            'joined' => $this->resource['joined'],
            'status' => $this->resource['status'],
            'totalBookings' => $this->resource['totalBookings'],
            'lastBooking' => $this->resource['lastBooking'],
        ];
    }
}
