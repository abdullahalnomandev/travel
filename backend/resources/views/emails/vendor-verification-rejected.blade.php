@component('mail::message')
# Verification Not Approved

Hi {{ $vendor->name }},

Thank you for submitting your vendor verification. We're unable to approve it at this time.

@component('mail::panel', ['color' => 'error'])
**Business Name:** {{ $vendor->business_name ?? $vendor->name }}
**Submission Date:** {{ $submissionDate ?? now()->format('F j, Y') }}
**Status:** Pending
**Reviewed By:** Verification Team
@endcomponent

## Issues Found

@if($reason)
{{ $reason }}
@else
Your verification submission needs additional information or corrections:

- Missing required documents
- Incomplete business information
- Identity verification issues
- Business registration concerns
- Policy compliance questions
@endif

## What You Can Do

1. Review the issues listed above
2. Gather any missing documents
3. Update your business information
4. Resubmit for verification

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorVerification()])
Update & Resubmit
@endcomponent

## Need Clarification?

Our verification team is happy to help clarify what's needed.

@component('mail::button', ['url' => \App\Support\FrontendUrl::support(), 'color' => 'secondary'])
Ask for Help
@endcomponent

---

We want to get your business verified. Please don't hesitate to reach out with questions.

Best regards,
{{ config('app.name') }} Team
@endcomponent
