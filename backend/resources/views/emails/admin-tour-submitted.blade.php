@component('mail::message')
# Tour submitted for approval

@if($admin)
Hi {{ $admin->name }},
@endif

**{{ $vendor->name }}** submitted **{{ $tour->title }}** for approval.

@component('mail::button', ['url' => \App\Support\FrontendUrl::adminTourApprovals()])
Review in admin
@endcomponent

{{ config('app.name') }}
@endcomponent
