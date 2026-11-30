@component('mail::message')
# New Customer Registration

Hi {{ $admin->name }},

A new customer has registered on the platform.

@component('mail::panel')
**Customer Name:** {{ $customer->name }}
**Email:** {{ $customer->email }}
**Phone:** {{ $customer->phone ?? 'N/A' }}
**Registration Date:** {{ $customer->created_at->format('F j, Y \a\t H:i') }}
**Status:** {{ ucfirst($customer->status ?? 'active') }}
@endcomponent

## Quick Info

- **Total Customers:** {{ \App\Models\User::where('role', 'user')->count() }}
- **New This Week:** {{ \App\Models\User::where('role', 'user')->where('created_at', '>=', now()->subDays(7))->count() }}

## Next Steps

You can review all customers in the admin dashboard, monitor sign-ups, and follow up when needed.

@component('mail::button', ['url' => \App\Support\FrontendUrl::adminCustomers()])
View All Customers
@endcomponent

All customer registrations are automatically logged and can be reviewed in your admin dashboard.

Best regards,
{{ config('app.name') }} Team
@endcomponent
