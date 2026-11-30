<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Resources\AdminNewsletterSubscriberResource;
use App\Mail\NewsletterSubscriptionConfirmationMail;
use App\Models\ActivityLog;
use App\Models\NewsletterSubscriber;
use App\Services\EmailNotificationService;
use App\Services\NewsletterSubscriberService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class NewsletterController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly NewsletterSubscriberService $newsletterSubscribers,
        private readonly EmailNotificationService $emailNotification,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('newsletter_subscribers', 'email'),
            ],
            'source' => ['sometimes', 'nullable', 'string', 'max:50'],
        ], [
            'email.unique' => 'This email is already subscribed to our newsletter.',
            'email.email' => 'Please enter a valid email address.',
        ]);

        $user = $request->user('sanctum');

        $subscriber = $this->newsletterSubscribers->subscribe(
            $validated['email'],
            $user?->id,
            $validated['source'] ?? 'website',
        );

        // Send newsletter subscription confirmation email
        if ($this->emailNotification->shouldSendNewsletterSubscriptionConfirmationEmail()) {
            Mail::to($subscriber->email)->send(new NewsletterSubscriptionConfirmationMail($subscriber));
        }

        $this->activityLog()->log(
            $user,
            ActivityLog::MODULE_NEWSLETTER,
            ActivityLog::ACTION_CREATED,
            "Newsletter subscription: {$subscriber->email}",
            $request,
            ['email' => $subscriber->email, 'source' => $subscriber->source],
            NewsletterSubscriber::class,
            $subscriber->id,
        );

        return response()->json([
            'message' => 'Thank you for subscribing to our newsletter!',
            'data' => new AdminNewsletterSubscriberResource($subscriber),
        ], 201);
    }
}
