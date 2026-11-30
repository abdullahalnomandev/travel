@component('mail::message')
# Welcome to {{ config('app.name') }}!

Hi {{ $user->name }},

Welcome aboard! We're excited to have you join our travel community.

## Your Account is Ready

Your email has been verified and your account is all set. Now you can:

- Browse and book amazing tours
- Save your favorite tours
- Manage your bookings
- Connect with tour operators
- Leave reviews of your experiences

## Get Started

Explore our featured tours and find your next adventure!

@component('mail::button', ['url' => \App\Support\FrontendUrl::tours()])
Browse Tours
@endcomponent

## What's New on {{ config('app.name') }}

- **1000+ Tours** across popular destinations
- **Trusted Operators** verified and reviewed by travelers
- **Best Prices** with price match guarantee
- **Traveler Protection** for all bookings

## Helpful Resources

- **How to Book:** Complete step-by-step guide
- **Safety Tips:** Travel safely and responsibly
- **FAQ:** Common questions answered
- **Traveler Community:** Connect with other travelers

## Stay Updated

Get exclusive deals, travel tips, and tour updates delivered to your inbox. Manage your email preferences anytime:

@component('mail::button', ['url' => \App\Support\FrontendUrl::accountSettings() . '#notifications', 'color' => 'secondary'])
Manage Preferences
@endcomponent

---

Questions or need help? Our support team is here for you.

Happy travels!
{{ config('app.name') }} Team
@endcomponent
