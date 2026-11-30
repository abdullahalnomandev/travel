<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureVendorVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isVendor()) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $profile = $user->vendorProfile;

        if (! $profile || ! $profile->isVerified()) {
            $status = $profile?->verification_status ?? 'unverified';

            return response()->json([
                'message' => match ($status) {
                    'pending' => 'Your vendor account is pending verification. You can use these features after admin approval.',
                    'rejected' => 'Your vendor verification was rejected. Please update your profile and reapply.',
                    default => 'Please complete vendor verification before using this feature.',
                },
                'verification_status' => $status,
                'error' => 'vendor_not_verified',
            ], 403);
        }

        return $next($request);
    }
}
