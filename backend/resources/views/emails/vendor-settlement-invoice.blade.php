@component('mail::message')
# Settlement Invoice - Period {{ $invoice->period_start->format('M Y') }}

Hi {{ $vendor->name }},

Your settlement invoice for {{ $invoice->period_start->format('F j, Y') }} to {{ $invoice->period_end->format('F j, Y') }} is ready.

@component('mail::panel')
**Invoice Number:** {{ $invoice->invoice_number }}  
**Period:** {{ $invoice->period_start->format('M j, Y') }} - {{ $invoice->period_end->format('M j, Y') }}  
**Total Bookings:** {{ count($invoice->lines) }}  
**Net Amount Due:** {{ $invoice->currency }} {{ number_format($invoice->net_total / 100, 2) }}
@endcomponent

## Settlement Breakdown

**Gross Earnings:** {{ $invoice->currency }} {{ number_format($invoice->gross_total / 100, 2) }}  
**Commission Fee ({{ $commissionRate ?? 20 }}%):** -{{ $invoice->currency }} {{ number_format($invoice->total_commission / 100, 2) }}  
**Refunds:** -{{ $invoice->currency }} {{ number_format($invoice->total_refunds / 100, 2) }}  
**Adjustments:** {{ $invoice->currency }} {{ number_format($invoice->adjustments / 100, 2) }}  

**Total Net:** {{ $invoice->currency }} {{ number_format($invoice->net_total / 100, 2) }}

## Payment Status

- **Invoice Date:** {{ $invoice->created_at->format('F j, Y') }}
- **Payment Date:** {{ $invoice->payment_date?->format('F j, Y') ?? 'Pending' }}
- **Status:** {{ ucfirst($invoice->status) }}

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorSettlementInvoice((string) ($invoice->invoice_number ?? $invoice->id))])
View Full Invoice
@endcomponent

---

Thank you for your business!

Best regards,  
{{ config('app.name') }} Team
@endcomponent
