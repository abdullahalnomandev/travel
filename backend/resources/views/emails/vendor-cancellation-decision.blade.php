@component('mail::message')
# Cancellation request {{ $cancellationRequest->status }}

Order **#{{ $order->order_number }}** ({{ $order->tour_title }})

@component('mail::panel')
**Status:** {{ ucfirst($cancellationRequest->status) }}
@if($cancellationRequest->decision_message)
**Message:** {{ $cancellationRequest->decision_message }}
@endif
@endcomponent

{{ config('app.name') }}
@endcomponent
