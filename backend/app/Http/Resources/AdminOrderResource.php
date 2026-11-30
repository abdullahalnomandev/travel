<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

class AdminOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $hasTicket = $this->ticket_pdf_path !== null
            && Storage::disk('local')->exists($this->ticket_pdf_path);

        return [
            'id' => $this->order_number,
            'customer' => $this->customer_name,
            'email' => $this->customer_email,
            'phone' => $this->customer_phone,
            'tour' => $this->tour_title,
            'tour_id' => $this->tour_id,
            'bokun_account_name' => $this->tour?->bokunAccount?->name,
            'tour_option' => $this->tour_option_name,
            'location' => $this->tour_location,
            'date' => $this->tour_date?->format('Y-m-d'),
            'time' => $this->tour_time,
            'guests' => $this->guest_count,
            'adults' => $this->adults,
            'children' => $this->children,
            'passengers' => $this->passengers ?? [],
            'guest_label' => $this->guestLabel(),
            'subtotal' => round($this->subtotal_amount / 100, 2),
            'amount' => round($this->total_amount / 100, 2),
            'coupon' => $this->couponListPayload(),
            'coupon_discount' => $this->couponDiscountForList(),
            'product_discount' => $this->productDiscountForList(),
            'currency' => $this->currency,
            'status' => $this->admin_status_label,
            'cancelled_by' => $this->cancellation_initiated_by,
            'payment_status' => $this->payment?->admin_status_label,
            'payment_method' => $this->payment?->payment_method,
            'payment_method_label' => $this->payment?->display_method,
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
            'paid_at' => $this->paid_at?->toIso8601String(),
            'fulfilled_at' => $this->fulfilled_at?->toIso8601String(),
            'has_ticket' => $hasTicket,
            'ticket_download_url' => $hasTicket ? $this->signedTicketUrl(download: true) : null,
        ];
    }

    protected function couponDiscountForList(): ?float
    {
        if ((int) $this->resource->coupon_discount <= 0) {
            return null;
        }

        return round($this->resource->coupon_discount / 100, 2);
    }

    protected function productDiscountForList(): ?float
    {
        if ((int) $this->resource->product_discount <= 0) {
            return null;
        }

        return round($this->resource->product_discount / 100, 2);
    }

    /**
     * @return array<string, mixed>|null
     */
    protected function couponListPayload(): ?array
    {
        if ((int) $this->resource->coupon_discount <= 0) {
            return null;
        }

        $snapshot = $this->resource->coupon_snapshot;

        if (! is_array($snapshot) || empty($snapshot['code'])) {
            return null;
        }

        $type = $snapshot['type'] ?? null;
        $value = isset($snapshot['value']) ? (int) $snapshot['value'] : null;

        return [
            'code' => (string) $snapshot['code'],
            'type' => $type,
            'value' => $type === 'percentage' ? $value : null,
        ];
    }

    private function signedTicketUrl(bool $download = false): string
    {
        $parameters = ['order' => $this->order_number];

        if ($download) {
            $parameters['download'] = 1;
        }

        return URL::temporarySignedRoute(
            'orders.ticket.view',
            now()->addDay(),
            $parameters
        );
    }
}
