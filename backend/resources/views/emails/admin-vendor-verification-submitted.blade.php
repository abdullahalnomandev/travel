@component('mail::message')
# Vendor verification submitted

@if($admin)
Hi {{ $admin->name }},
@endif

**{{ $vendor->name }}** submitted their verification application for review.

@component('mail::panel')
**Business:** {{ $profile->business_name ?? $vendor->name }}
**Email:** {{ $vendor->email }}
**Commission suggested:** {{ $profile->suggested_commission_percent ?? '—' }}%
@endcomponent

@component('mail::button', ['url' => \App\Support\FrontendUrl::adminVendorVerifications()])
Review application
@endcomponent

{{ config('app.name') }}
@endcomponent
