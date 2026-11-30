<?php

namespace App\Services;

use App\Events\UserNotificationSent;
use App\Models\UserNotification;
use Illuminate\Support\Facades\Log;

class SocketNotificationPublisher
{
    public function publish(UserNotification $notification): void
    {
        if (config('broadcasting.default') === 'null') {
            return;
        }

        try {
            broadcast(new UserNotificationSent($notification));
        } catch (\Throwable $exception) {
            Log::warning('Broadcast notification failed.', [
                'notification_id' => $notification->id,
                'user_id' => $notification->user_id,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
