@component('mail::message')
# New Vendor Registration

Hi {{ $admin->name }},

A new vendor has registered on the platform and is awaiting verification.

@component('mail::panel')
**Business Name:** {{ $vendor->business_name ?? $vendor->name }}  
**Contact:** {{ $vendor->name }}  
**Email:** {{ $vendor->email }}  
**Phone:** {{ $vendor->phone ?? 'N/A' }}  
**Registration Date:** {{ $vendor->created_at->format('F j, Y \a\t H:i') }}  
**Verification Status:** Pending
@endcomponent

## Quick Info

- **Total Vendors:** {{ \App\Models\User::where('role', 'vendor')->count() }}
- **Pending Verification:** {{ \App\Models\User::where('role', 'vendor')->whereDoesntHave('vendorProfile')->count() ?? 0 }}
- **Verified Vendors:** {{ \App\Models\User::where('role', 'vendor')->whereHas('vendorProfile', fn($q) => $q->where('verified_at', '!=', null))->count() ?? 0 }}

## What's Next

Review the vendor's information and decide whether to approve or request additional documentation:

@component('mail::button', ['url' => \App\Support\FrontendUrl::adminVendorShow($vendor->id)])
Review Vendor Profile
@endcomponent

## Verification Checklist

- [ ] Business information complete
- [ ] Contact details verified
- [ ] Documents submitted and valid
- [ ] No policy violations
- [ ] Commission rate set

---

All new vendor registrations are logged and can be reviewed in your admin dashboard.

Best regards,  
{{ config('app.name') }} Team
@endcomponent
