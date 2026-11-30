@component('mail::message')
# Cancellation Request Decision

Hi {{ $order->customer_name }},

Your cancellation request for order #{{ $order->order_number }} has been reviewed.

@component('mail::panel', ['color' => $cancellationRequest->status === 'approved' ? 'success' : ($cancellationRequest->status === 'rejected' ? 'error' : 'default')])
**Order Number:** #{{ $order->order_number }}
**Tour:** {{ $order->tour_title }}
**Request Date:** {{ $cancellationRequest->created_at->format('F j, Y') }}
**Decision:** {{ ucfirst($cancellationRequest->status) }}
@endcomponent

@if($cancellationRequest->status === 'approved')

## Cancellation Approved

Your cancellation request has been approved. Here are the details:

- **Refund Amount:** {{ $order->currency }} {{ number_format($refundAmount / 100, 2) }}
- **Processing Timeline:** 3-5 business days
- **Refund Method:** Original payment method

The refund will be processed immediately and should appear in your account within 3-5 business days.

@component('mail::button', ['url' => \App\Support\FrontendUrl::bookingShow($order->order_number)])
View Order Details
@endcomponent

@elseif($cancellationRequest->status === 'rejected')

## Cancellation Request Declined

Unfortunately, your cancellation request could not be approved.

@if($cancellationRequest->message)
**Reason:**
{{ $cancellationRequest->message }}
@endif

## Next Steps

If you believe this decision is incorrect or would like to discuss further:

@component('mail::button', ['url' => \App\Support\FrontendUrl::support()])
Contact Support
@endcomponent

@endif

---

Questions? Our support team is here to help.

Best regards,
{{ config('app.name') }} Team
@endcomponent
