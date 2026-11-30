<?php

namespace App\Http\Controllers;

use App\Support\EmailNotificationRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationPreferenceController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $preferences = $this->resolvedPreferencesForUser($user);

        $payload = [
            'data' => $preferences,
        ];

        $payload['email_locks'] = EmailNotificationRules::preferenceKeysToCamel(
            $this->lockedPreferenceKeysFor($user),
        );

        return response()->json($payload);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'desktop_enabled' => ['sometimes', 'boolean'],
            'booking_updates' => ['sometimes', 'boolean'],
            'promotions' => ['sometimes', 'boolean'],
            'newsletter' => ['sometimes', 'boolean'],
            'orders' => ['sometimes', 'boolean'],
            'payments' => ['sometimes', 'boolean'],
            'reviews' => ['sometimes', 'boolean'],

            // Customer email preferences
            'email_order_confirmation' => ['sometimes', 'boolean'],
            'email_order_ready_for_review' => ['sometimes', 'boolean'],
            'email_payment_refund_confirmation' => ['sometimes', 'boolean'],
            'email_cancellation_request_status' => ['sometimes', 'boolean'],
            'email_order_cancelled_notice' => ['sometimes', 'boolean'],
            'email_welcome_email' => ['sometimes', 'boolean'],
            'email_suspicious_activity_alerts' => ['sometimes', 'boolean'],
            'email_newsletter' => ['sometimes', 'boolean'],

            // Vendor email preferences
            'email_tour_approval_rejection' => ['sometimes', 'boolean'],
            'email_vendor_verification_status' => ['sometimes', 'boolean'],
            'email_vendor_registration_welcome' => ['sometimes', 'boolean'],
            'email_cancellation_vendor_decision' => ['sometimes', 'boolean'],
            'email_withdrawal_status_updates' => ['sometimes', 'boolean'],
            'email_settlement_invoice_details' => ['sometimes', 'boolean'],
            'email_settlement_invoice_paid_vendor' => ['sometimes', 'boolean'],
            'email_new_review_notification' => ['sometimes', 'boolean'],
            'email_order_received' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();
        $preferences = array_merge($user->resolvedNotificationPreferences(), $validated);
        $preferences = $this->resolvedPreferencesForUser($user, $preferences);

        $user->update(['notification_preferences' => $preferences]);

        $payload = [
            'message' => 'Notification preferences updated.',
            'data' => $preferences,
        ];

        $payload['email_locks'] = EmailNotificationRules::preferenceKeysToCamel(
            $this->lockedPreferenceKeysFor($user),
        );

        return response()->json($payload);
    }

    /**
     * @return list<string>
     */
    private function lockedPreferenceKeysFor($user): array
    {
        if ($user->isVendor()) {
            return EmailNotificationRules::lockedVendorPreferenceKeys();
        }

        if ($user->role === 'user') {
            return EmailNotificationRules::lockedCustomerPreferenceKeys();
        }

        return [];
    }

    /**
     * @param  array<string, mixed>|null  $preferences
     * @return array<string, mixed>
     */
    private function resolvedPreferencesForUser($user, ?array $preferences = null): array
    {
        $preferences ??= $user->resolvedNotificationPreferences();

        if ($user->isVendor()) {
            return EmailNotificationRules::enforceLockedVendorPreferences($preferences);
        }

        if ($user->role === 'user') {
            return EmailNotificationRules::enforceLockedCustomerPreferences($preferences);
        }

        return $preferences;
    }
}
