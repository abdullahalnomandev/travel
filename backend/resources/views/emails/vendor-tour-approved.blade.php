@component('mail::message')
# Tour Approved! ✅

Hi {{ $vendor->name }},

Great news! Your tour has been approved and is now live on our platform.

@component('mail::panel', ['color' => 'success'])
**Tour:** {{ $tour->title }}
**Status:** Published
**Approval Date:** {{ now()->format('F j, Y') }}
@endcomponent

## Your Tour is Now Live!

Customers can now discover and book your tour. Here's what happens next:

1. **Customers can see your tour** on our marketplace
2. **Bookings will start coming in** for your available dates
3. **You'll receive notifications** for each new booking
4. **Manage everything** from your vendor dashboard

## Quick Stats

- Tour Category: {{ $tour->category?->name ?? 'N/A' }}
- Locations: {{ $tour->location }}
- Price: {{ $tour->currency ?? 'USD' }} {{ number_format($tour->base_price / 100, 2) }}/person

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorTourShow($tour->id), 'color' => 'success'])
Manage Your Tour
@endcomponent

## Tips for Success

- **Keep availability updated** so customers can book with confidence
- **Respond quickly** to customer inquiries and bookings
- **Encourage reviews** after each tour for better visibility
- **Update tour details** regularly with photos and information

Questions? Visit our vendor help center or contact support.

Best regards,
{{ config('app.name') }} Team
@endcomponent
