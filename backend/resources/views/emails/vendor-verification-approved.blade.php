@component('mail::message')
# Verification Approved!

Hi {{ $vendor->name }},

Congratulations! Your vendor verification has been approved.

@component('mail::panel', ['color' => 'success'])
**Business Name:** {{ $vendor->business_name ?? $vendor->name }}
**Verification Date:** {{ now()->format('F j, Y') }}
**Commission Rate:** {{ $commissionRate ?? 20 }}%
**Status:** Verified
@endcomponent

## You're Now a Verified Vendor!

Your vendor account is now fully verified. You can:

- Create and publish tours
- Accept customer bookings
- Manage your earnings
- Process withdrawals
- Access vendor analytics

## Next Steps

1. **Upload your tours** to get started
2. **Set your availability** for each tour
3. **Start accepting bookings** from customers
4. **Monitor your earnings** on the dashboard

@component('mail::button', ['url' => \App\Support\FrontendUrl::vendorTourCreate(), 'color' => 'success'])
Create Your First Tour
@endcomponent

## Commission Structure

- **Your Commission:** {{ (100 - ($commissionRate ?? 20)) }}% of booking amount
- **Platform Fee:** {{ $commissionRate ?? 20 }}%
- **Minimum Payout:** {{ $minimumPayout ?? '$50' }}
- **Payout Schedule:** Weekly payouts to your bank account

## Helpful Resources

- Tour creation guide
- Best practices for attracting customers
- Pricing recommendations
- Customer communication tips

---

Welcome to our vendor community! We're excited to help you grow your business.

Best regards,
{{ config('app.name') }} Team
@endcomponent
