@component('mail::message')
@if($forAdmin)
# Settlement invoice marked paid
@else
# Settlement invoice paid
@endif

Invoice **{{ $invoice->invoice_number }}** for period **{{ $invoice->periodLabel() }}**.

@component('mail::panel')
**Net payout:** {{ $invoice->currency }} {{ number_format($invoice->net_amount / 100, 2) }}
**Status:** Paid
@endcomponent

{{ config('app.name') }}
@endcomponent
