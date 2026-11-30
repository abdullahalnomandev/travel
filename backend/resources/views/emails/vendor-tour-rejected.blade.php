@component('mail::message')
# Tour Submission Not Approved

Hi {{ $vendor->name }},

Thank you for submitting your tour. Unfortunately, it was not approved at this time.

@component('mail::panel', ['color' => 'error'])
**Tour Title:** {{ $tour->title }}
**Submission Date:** {{ $tour->created_at->format('F j, Y') }}
**Status:** Rejected
**Reviewed By:** Admin Team
@endcomponent

## Why It Wasn't Approved

@if($reason)
{{ $reason }}
@else
Your tour submission didn't meet one or more of our platform requirements. Common reasons include:

- Incomplete tour information
- Missing or low-quality images
- Pricing concerns
- Availability issues
- Policy violations
@endif

## What You Can Do

1. **Review our guidelines** for tour submissions
2. **Update your tour** with the necessary changes
3. **Resubmit for approval** when ready
4. **Contact support** if you need clarification

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorTourEdit($tour->id)])
Edit & Resubmit Tour
@endcomponent

## Need Help?

Our vendor support team is ready to help you get your tour approved.

@component('mail::button', ['url' => \App\Support\FrontendUrl::support(), 'color' => 'secondary'])
Contact Vendor Support
@endcomponent

---

We want to help you succeed! Don't hesitate to reach out with questions.

Best regards,
{{ config('app.name') }} Team
@endcomponent
