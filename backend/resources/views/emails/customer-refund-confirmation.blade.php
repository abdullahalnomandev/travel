@component('mail::message')
# Refund Processed

Hi {{ $order->customer_name }},

Your refund has been processed successfully.

@component('mail::panel')
**Order Number:** #{{ $order->order_number }}
**Tour:** {{ $order->tour_title }}
**Refund Amount:** {{ $order->currency }} {{ number_format($refundAmount / 100, 2) }}
**Processing Date:** {{ now()->format('F j, Y') }}
**Expected Timeline:** 3-5 business days to your account
@endcomponent

## Refund Details

- **Original Booking Amount:** {{ $order->currency }} {{ number_format($order->total_amount / 100, 2) }}
- **Refund Amount:** {{ $order->currency }} {{ number_format($refundAmount / 100, 2) }}
- **Refund Method:** {{ $refundMethod ?? 'Original payment method' }}
- **Status:** Processing

## What Happens Next?

The refund will be returned to your original payment method (bank account or credit card) within 3-5 business days. Please note:

- Your bank may take additional time to credit your account
- Some banks show refunds as pending before they settle
- Contact your bank if you don't see the refund within 7 days

## Need Help?

If you have questions about your refund:

@component('mail::button', ['url' => \App\Support\FrontendUrl::support()])
Contact Support
@endcomponent

---

We appreciate your understanding. We hope to welcome you back for another tour in the future!

Best regards,
{{ config('app.name') }} Team
@endcomponent
