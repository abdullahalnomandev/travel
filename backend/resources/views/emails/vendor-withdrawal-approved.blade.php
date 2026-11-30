@component('mail::message')
# Withdrawal Approved

Hi {{ $vendor->name }},

Your withdrawal request has been approved and is being processed.

@component('mail::panel', ['color' => 'success'])
**Withdrawal Number:** {{ $withdrawal->withdrawal_number }}
**Amount:** {{ $withdrawal->currency }} {{ number_format($withdrawal->net_amount / 100, 2) }}
**Request Date:** {{ $withdrawal->created_at->format('F j, Y') }}
**Status:** Processing
**Expected Timeline:** 2-5 business days
@endcomponent

## Withdrawal Details

- **Gross Amount:** {{ $withdrawal->currency }} {{ number_format($withdrawal->gross_amount / 100, 2) }}
- **Fees:** {{ $withdrawal->currency }} {{ number_format(($withdrawal->gross_amount - $withdrawal->net_amount) / 100, 2) }}
- **Net Amount:** {{ $withdrawal->currency }} {{ number_format($withdrawal->net_amount / 100, 2) }}
- **Bank Account:** **** **** **** {{ substr($withdrawal->wallet->bank_account ?? '1234', -4) }}

## What Happens Next

1. Your withdrawal is now queued for processing
2. Your bank will receive the transfer within 2-5 business days
3. Your bank will then credit your account (1-2 additional days)

@if($withdrawal->admin_note)
**Note from Admin:**
{{ $withdrawal->admin_note }}
@endif

## View Your Earnings

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorWallet(), 'color' => 'success'])
View Wallet & Earnings
@endcomponent

---

Questions? Our support team is here to help.

Best regards,
{{ config('app.name') }} Team
@endcomponent
