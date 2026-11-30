@component('mail::message')
# {{ $attempt >= 2 ? 'We\'d Still Love to Hear From You' : 'How Was Your Tour?' }}

Hi {{ $order->customer_name }},

@if($attempt >= 2)
Just a friendly follow-up — we'd still love to know how **{{ $order->tour_title }}** went, whenever you get a moment.
@else
Your tour with us is complete! We'd love to hear about your experience with **{{ $order->tour_title }}**.
@endif

@component('mail::panel')
**Tour:** {{ $order->tour_title }}
**Date:** {{ $order->tour_date?->format('F j, Y') }}
**Order Number:** #{{ $order->order_number }}
@endcomponent

## Why leave a review?

- Help other travelers decide with confidence
- Give the vendor feedback to improve their tours
- It only takes a minute — rating, a short note, and a photo if you'd like

@component('mail::button', ['url' => \App\Support\FrontendUrl::reviewOrder($order->order_number)])
Write a Review
@endcomponent

@if($attempt >= 2)
This is the last reminder we'll send — but there's no deadline, you're always welcome to leave a review anytime from your dashboard.
@endif

---

Thanks for traveling with us!

Best regards,
{{ config('app.name') }} Team
@endcomponent
