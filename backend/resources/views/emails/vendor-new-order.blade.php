@component('mail::message')
# New Booking Received!

Hi {{ $vendor->name }},

Great news! You've received a new booking for one of your tours.

@component('mail::panel')
**Order Number:** #{{ $order->order_number }}
**Tour:** {{ $order->tour_title }}
**Tour Date:** {{ $order->tour_date->format('F j, Y') }}
**Time:** {{ $order->tour_time }}
**Guests:** {{ $order->guest_count }}
**Total Amount:** {{ $order->currency }} {{ number_format($order->total_amount / 100, 2) }}
@endcomponent

## Customer Information

- **Name:** {{ $order->customer_name }}
- **Email:** {{ $order->customer_email }}
- **Phone:** {{ $order->customer_phone }}

@if($order->notes)
## Special Notes

{{ $order->notes }}
@endif

## What's Next?

1. **Review the booking** in your dashboard
2. **Confirm availability** for the tour date
3. **Communicate with the customer** if needed
4. **Prepare for the tour** on the scheduled date

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorOrderShow($order->id)])
View Booking Details
@endcomponent

## Payment Status

Payment Confirmed - Amount collected: {{ $order->currency }} {{ number_format($order->total_amount / 100, 2) }}

Your earnings for this booking:
- Commission Rate: {{ $vendor->commission_percent ?? 20 }}%
- Your Earnings: {{ $order->currency }} {{ number_format(($order->total_amount * (100 - ($vendor->commission_percent ?? 20))) / 10000, 2) }}

---

Need help? Contact our support team or visit your vendor dashboard.

Best regards,
{{ config('app.name') }} Team
@endcomponent
