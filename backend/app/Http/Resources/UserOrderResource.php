<?php

namespace App\Http\Resources;

use App\Support\OrderProductKind;
use App\Support\TourImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

class UserOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $hasTicket = $this->ticket_pdf_path !== null
            && Storage::disk('local')->exists($this->ticket_pdf_path);

        $this->loadMissing('tour');

        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'product_kind' => OrderProductKind::forOrder($this->resource),
            'tour_category' => $this->tour?->category,
            'status' => $this->status,
            'status_label' => $this->admin_status_label,
            'payment_status' => $this->when(
                $this->relationLoaded('payment') && $this->payment,
                fn () => $this->payment->status,
            ),
            'cancelled_by' => $this->cancellation_initiated_by,
            'customer_name' => $this->customer_name,
            'customer_email' => $this->customer_email,
            'customer_phone' => $this->customer_phone,
            'tour_id' => $this->tour_id,
            'tour_slug' => $this->tour_slug,
            'tour_title' => $this->tour_title,
            'tour_location' => $this->tour_location,
            'tour_image' => TourImageStorage::url($this->tour_image),
            'tour_option_name' => $this->tour_option_name,
            'pickup_label' => $this->resource->bokunPlaceLabel($this->bokun_pickup_place_id),
            'dropoff_label' => $this->resource->bokunPlaceLabel($this->bokun_dropoff_place_id),
            'tour_date' => $this->tour_date?->format('Y-m-d'),
            'tour_date_label' => $this->tour_date?->format('M j, Y'),
            'tour_time' => $this->tour_time,
            'adults' => $this->adults,
            'children' => $this->children,
            'passengers' => $this->passengers ?? [],
            'guest_count' => $this->guest_count,
            'guest_label' => $this->guestLabel(),
            'total_amount' => $this->total_amount,
            'currency' => $this->currency,
            'price' => round($this->total_amount / 100, 2),
            'notes' => $this->notes,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'fulfilled_at' => $this->fulfilled_at?->toIso8601String(),
            'has_ticket' => $hasTicket,
            'ticket_url' => $hasTicket ? $this->signedTicketUrl() : null,
            'ticket_download_url' => $hasTicket ? $this->signedTicketUrl(download: true) : null,
            'created_at' => $this->created_at?->toIso8601String(),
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
