@component('mail::message')
# {{ $event === 'cancelled' ? 'Order cancelled' : 'New order received' }}

@if($admin)
Hi {{ $admin->name }},
@endif

@if($event === 'cancelled')
An order has been cancelled on the platform.
@else
A new paid order has been placed.
@endif

@component('mail::panel')
**Order:** {{ $order->order_number }}
**Tour:** {{ $order->tour_title }}
**Customer:** {{ $order->customer_name }} ({{ $order->customer_email }})
**Guests:** {{ $order->guest_count }}
**Total:** {{ $order->currency }} {{ number_format($order->total_amount / 100, 2) }}
@endcomponent

@component('mail::button', ['url' => \App\Support\FrontendUrl::adminOrderShow($order->order_number)])
View order
@endcomponent

{{ config('app.name') }}
@endcomponent
