<?php

namespace App\Support;

use App\Models\AdminSetting;
use App\Models\User;

class AdminNotificationRecipients
{
    /**
     * @return list<string>
     */
    public static function emails(): array
    {
        $notifications = AdminSetting::instance()->notifications ?? [];
        $emails = [];

        $primary = trim((string) ($notifications['recipient_email'] ?? ''));
        if ($primary === '') {
            $business = AdminSetting::instance()->business ?? [];
            $primary = trim((string) ($business['email'] ?? ''));
        }
        if ($primary !== '') {
            $emails[] = $primary;
        }

        $staff = User::query()
            ->whereIn('role', ['admin', 'manager'])
            ->where('status', 'Active')
            ->pluck('email')
            ->all();

        return array_values(array_unique(array_filter(array_merge($emails, $staff))));
    }

    public static function primaryAdminUser(): ?User
    {
        return User::query()
            ->whereIn('role', ['admin', 'manager'])
            ->where('status', 'Active')
            ->orderByRaw("CASE WHEN role = 'admin' THEN 0 ELSE 1 END")
            ->first();
    }
}
