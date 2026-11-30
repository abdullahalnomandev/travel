<?php

namespace App\Http\Resources;

use App\Models\Order;
use App\Models\Payment;
use App\Support\TourImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

class AdminOrderDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $hasTicket = $this->ticket_pdf_path !== null
            && Storage::disk('local')->exists($this->ticket_pdf_path);

        $payment = $this->relationLoaded('payment') ? $this->payment : null;

        return [
            'id' => $this->order_number,
            'status' => $this->admin_status_label,
            'payment_status' => $payment?->admin_status_label,
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
            'has_ticket' => $hasTicket,
            'ticket_download_url' => $hasTicket ? $this->signedTicketUrl(download: true) : null,
            'tour' => [
                'title' => $this->tour_title,
                'location' => $this->tour_location,
                'description' => $this->tour_description,
                'image' => TourImageStorage::url($this->tour_image),
                'date' => $this->tour_date?->format('Y-m-d'),
                'time' => $this->tour_time,
                'duration' => $this->tour_duration,
                'option_name' => $this->tour_option_name,
                'option_description' => $this->tour_option_description,
            ],
            'traveler' => [
                'full_name' => $this->customer_name,
                'email' => $this->customer_email,
                'phone' => $this->customer_phone,
                'adults' => $this->adults,
                'children' => $this->children,
                'passengers' => $this->passengers ?? [],
                'guest_label' => $this->guestLabel(),
            ],
            'pricing' => $this->pricingBlock(),
            'payment' => $payment ? [
                'id' => $payment->id,
                'method' => $payment->display_method,
                'status' => $payment->admin_status_label,
                'transaction_number' => $payment->transaction_number,
                'paid_at' => $payment->paid_at?->toIso8601String(),
                'refunded_at' => $payment->refunded_at?->toIso8601String(),
            ] : null,
            'timeline' => $this->timelineSteps(),
            'cancellation' => $this->cancellationSummary(),
            'booking_questions' => $this->bookingQuestionGroups(),
            'transfer_reference' => $this->transferReference(),
            'bokun' => [
                'confirmation_code' => $this->bokun_confirmation_code,
                'booking_id' => $this->bokun_booking_id,
                'status' => $this->bokun_status,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function pricingBlock(): array
    {
        $subtotal = round($this->subtotal_amount / 100, 2);
        $total = round($this->total_amount / 100, 2);
        $couponDiscount = (int) $this->coupon_discount > 0
            ? round($this->coupon_discount / 100, 2)
            : null;
        $productDiscount = (int) $this->product_discount > 0
            ? round($this->product_discount / 100, 2)
            : null;

        $platformNet = $this->platformNetDollars();

        return [
            'currency' => 'USD',
            'guest_count' => $this->guest_count,
            'subtotal' => $subtotal,
            'product_discount' => $productDiscount,
            'coupon_discount' => $couponDiscount,
            'coupon' => $this->couponDetailPayload(),
            'total' => $total,
            'commission_percent' => $this->commission_percent,
            'commission_amount' => $this->commission_amount !== null
                ? round((int) $this->commission_amount / 100, 2)
                : null,
            'vendor_payable' => $this->getRawOriginal('vendor_payable') !== null
                ? round((int) $this->vendor_payable / 100, 2)
                : null,
            'platform_net' => $platformNet,
        ];
    }

    protected function platformNetDollars(): ?float
    {
        $keeps = $this->platformKeepsCents();

        if ($keeps === null) {
            return null;
        }

        $netCents = $keeps - $this->adminAbsorbedDiscountCents();

        return round($netCents / 100, 2);
    }

    /**
     * @return array<string, mixed>|null
     */
    protected function couponDetailPayload(): ?array
    {
        if ((int) $this->coupon_discount <= 0) {
            return null;
        }

        $snapshot = $this->coupon_snapshot;

        if (! is_array($snapshot) || empty($snapshot['code'])) {
            return null;
        }

        $type = $snapshot['type'] ?? null;
        $value = isset($snapshot['value']) ? (int) $snapshot['value'] : null;

        return [
            'code' => (string) $snapshot['code'],
            'type' => $type,
            'value' => $type === 'percentage' ? $value : null,
            'scope' => $snapshot['scope'] ?? $this->couponScope(),
        ];
    }

    /**
     * @return list<array{label: string, done: bool, at: ?string}>
     */
    protected function timelineSteps(): array
    {
        $payment = $this->relationLoaded('payment') ? $this->payment : null;
        $status = Order::normalizeStatus((string) $this->status);
        $paymentPaid = $payment && in_array($payment->status, [Payment::STATUS_PAID, Payment::STATUS_REFUNDED], true);

        $steps = [
            [
                'label' => 'Order placed',
                'done' => true,
                'at' => $this->created_at?->toIso8601String(),
            ],
            [
                'label' => 'Payment received',
                'done' => $paymentPaid,
                'at' => $paymentPaid ? ($payment->paid_at ?? $this->paid_at)?->toIso8601String() : null,
            ],
            [
                'label' => 'Ticket issued',
                'done' => $this->fulfilled_at !== null,
                'at' => $this->fulfilled_at?->toIso8601String(),
            ],
        ];

        if ($status === Order::STATUS_CANCELED) {
            $steps[] = [
                'label' => 'Canceled',
                'done' => true,
                'at' => $this->cancelled_at?->toIso8601String(),
            ];
        } elseif ($status === Order::STATUS_COMPLETE) {
            $steps[] = [
                'label' => 'Completed',
                'done' => true,
                'at' => $this->completed_at?->toIso8601String()
                    ?? $this->tour_date?->endOfDay()->toIso8601String(),
            ];
        } else {
            $steps[] = [
                'label' => 'Tour date',
                'done' => $this->tour_date && $this->tour_date->isPast(),
                'at' => $this->tourStartsAtIso(),
            ];
        }

        if ($payment?->status === Payment::STATUS_REFUNDED) {
            $steps[] = [
                'label' => 'Refunded',
                'done' => true,
                'at' => ($payment->refunded_at ?? $payment->updated_at)?->toIso8601String(),
            ];
        }

        return $steps;
    }

    protected function tourStartsAtIso(): ?string
    {
        if (! $this->tour_date) {
            return null;
        }

        $date = $this->tour_date->format('Y-m-d');
        $time = trim((string) ($this->tour_time ?? ''));

        if ($time === '' || in_array($time, ['00:00', '00:00:00'], true)) {
            return $this->tour_date->copy()->endOfDay()->toIso8601String();
        }

        try {
            return \Illuminate\Support\Carbon::parse("{$date} {$time}")->toIso8601String();
        } catch (\Throwable) {
            return $this->tour_date->toIso8601String();
        }
    }

    /**
     * @return array<string, mixed>|null
     */
    protected function cancellationSummary(): ?array
    {
        $status = Order::normalizeStatus((string) $this->status);

        if ($status !== Order::STATUS_CANCELED && ! $this->cancellation_initiated_by) {
            return null;
        }

        return [
            'initiated_by' => $this->cancellation_initiated_by,
            'reason' => $this->cancellation_reason,
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'request' => null,
        ];
    }

    /**
     * @return list<array{title: string, items: list<array{label: string, value: string}>}>
     */
    protected function bookingQuestionGroups(): array
    {
        $answers = $this->bokun_answers;

        if (! is_array($answers) || $answers === []) {
            return [];
        }

        $ordered = [];
        $index = [];

        foreach ($answers as $row) {
            if (! is_array($row)) {
                continue;
            }

            $groupKey = (string) ($row['group'] ?? 'other');
            $passengerIndex = $row['passenger_index'] ?? null;

            $title = match ($groupKey) {
                'contact' => 'Contact',
                'booking' => 'Booking',
                'pickup' => 'Pickup',
                'dropoff' => 'Drop-off',
                'passenger' => 'Guest '.((int) $passengerIndex + 1),
                default => ucfirst($groupKey),
            };

            $bucketKey = $title;

            if (! isset($index[$bucketKey])) {
                $index[$bucketKey] = count($ordered);
                $ordered[] = ['title' => $title, 'items' => []];
            }

            $ordered[$index[$bucketKey]]['items'][] = [
                'label' => (string) ($row['label'] ?? ''),
                'value' => (string) ($row['display_value'] ?? $row['value'] ?? ''),
            ];
        }

        return $ordered;
    }

    /**
     * @return array<string, int>|null
     */
    protected function transferReference(): ?array
    {
        $pickup = $this->bokun_pickup_place_id;
        $dropoff = $this->bokun_dropoff_place_id;

        if (! $pickup && ! $dropoff) {
            return null;
        }

        return [
            'pickup_place_id' => $pickup ? (int) $pickup : null,
            'dropoff_place_id' => $dropoff ? (int) $dropoff : null,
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
