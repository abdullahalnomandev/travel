@component('mail::message')
# Subscription Confirmed

Hi {{ $subscriber->email ?? $subscriber->name }},

Thank you for subscribing to our newsletter!

@component('mail::panel')
**Subscription Date:** {{ now()->format('F j, Y') }}
**Email:** {{ $subscriber->email ?? $subscriber->name }}
**Status:** Active
@endcomponent

## What You'll Receive

We send regular updates with:

- **Travel Tips & Guides** - Insider tips for better trips
- **Exclusive Deals** - Early access to special promotions
- **New Tours** - Discover newly launched tours
- **Curated Content** - Stories from fellow travelers

Expect emails **2-3 times per month**.

## Unsubscribe Anytime

Don't want to receive emails? You can unsubscribe with one click at the bottom of any email.

---

Welcome to our community!

Best regards,
{{ config('app.name') }} Team
@endcomponent
