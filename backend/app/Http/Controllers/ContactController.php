<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Mail\NewSupportMessageMail;
use App\Models\ActivityLog;
use App\Models\AdminSetting;
use App\Models\SupportMessage;
use App\Services\EmailNotificationService;
use App\Services\NotificationService;
use App\Support\AdminSettingsSupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class ContactController extends Controller
{
    use LogsActivity;

    public function __construct(private readonly NotificationService $notifications) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'subject' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $user = $request->user('sanctum');

        $supportMessage = SupportMessage::query()->create([
            'user_id' => $user?->id,
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'subject' => $validated['subject'],
            'message' => $validated['message'],
            'status' => SupportMessage::STATUS_OPEN,
            'is_read' => false,
        ]);

        $this->notifyAdmin($supportMessage);
        $this->notifications->supportMessageReceived($supportMessage);

        $this->activityLog()->log(
            $user,
            ActivityLog::MODULE_MESSAGES,
            ActivityLog::ACTION_CREATED,
            "New support message from {$validated['name']}: {$validated['subject']}",
            $request,
            ['email' => $validated['email'], 'subject' => $validated['subject']],
            SupportMessage::class,
            $supportMessage->id,
        );

        return response()->json([
            'message' => 'Thank you! Your message has been sent. We will get back to you shortly.',
            'data' => [
                'id' => $supportMessage->id,
                'subject' => $supportMessage->subject,
                'status' => $supportMessage->status_label,
            ],
        ], 201);
    }

    private function notifyAdmin(SupportMessage $supportMessage): void
    {
        $setting = AdminSetting::instance();
        $notifications = AdminSettingsSupport::mergeSection($setting, 'notifications');

        if (! EmailNotificationService::instance()->isNotificationSettingEnabled('new_message')) {
            return;
        }

        $recipient = $notifications['recipient_email'] ?? null;

        if (! $recipient) {
            $business = AdminSettingsSupport::mergeSection($setting, 'business');
            $recipient = $business['email'] ?? null;
        }

        if (! $recipient) {
            return;
        }

        Mail::to($recipient)->send(new NewSupportMessageMail($supportMessage));
    }
}
