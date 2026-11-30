@component('mail::message')
# New Review Received!

Hi {{ $vendor->name }},

You've received a new review from a customer!

@component('mail::panel')
**Tour:** {{ $review->tour->title ?? 'N/A' }}
**Customer:** {{ $review->customer_name }}
**Rating:** {{ str_repeat('★', $review->rating) }} ({{ $review->rating }}/5)
**Date:** {{ $review->created_at->format('F j, Y') }}
@endcomponent

## Customer Review

> "{{ $review->comment }}"

## Impact on Your Tour

- ★ **Current Average Rating:** {{ $tourAverageRating ?? 4.5 }} / 5
- ★ **Total Reviews:** {{ $totalReviews ?? 0 }}
- ★ **Booking Impact:** Positive reviews help attract more customers

## What You Can Do

1. **Thank the customer** for their feedback
2. **Respond to the review** with a professional message
3. **Use feedback** to improve your tours

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorReviewShow($review->id)])
View & Respond to Review
@endcomponent

## Grow Your Rating

Great reviews attract more customers and increase bookings. Keep delivering amazing experiences!

---

Keep up the great work!

Best regards,
{{ config('app.name') }} Team
@endcomponent
