@component('mail::message')
# Withdrawal Request Declined

Hi {{ $vendor->name }},

Your withdrawal request could not be processed.

@component('mail::panel', ['color' => 'error'])
**Withdrawal Number:** {{ $withdrawal->withdrawal_number }}
**Requested Amount:** {{ $withdrawal->currency }} {{ number_format($withdrawal->gross_amount / 100, 2) }}
**Request Date:** {{ $withdrawal->created_at->format('F j, Y') }}
**Status:** Rejected
@endcomponent

## Why It Was Declined

@if($withdrawal->admin_note)
{{ $withdrawal->admin_note }}
@else
- Insufficient balance
- Account verification pending
- Suspicious activity detected
- Policy violation
- Bank account issue
@endif

## What You Can Do

@if($refundToWallet ?? true)
The requested amount has been returned to your wallet account. You can:

1. Update your bank account information
2. Resubmit a new withdrawal request
3. Contact support for more information

@endif

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorWallet()])
View Your Wallet
@endcomponent

## Need Help?

Our team is here to assist you.

@component('mail::button', ['url' => \App\Support\FrontendUrl::support(), 'color' => 'secondary'])
Contact Support
@endcomponent

---

We want to get your withdrawal processed. Please reach out if you have questions.

Best regards,
{{ config('app.name') }} Team
@endcomponent
