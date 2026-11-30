<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminNewsletterSubscriberResource;
use App\Models\ActivityLog;
use App\Models\NewsletterSubscriber;
use App\Services\NewsletterSubscriberService;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminNewsletterSubscriberController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly NewsletterSubscriberService $newsletterSubscribers,
    ) {}

    public function stats(): JsonResponse
    {
        return response()->json([
            'data' => $this->newsletterSubscribers->stats(),
        ]);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $subscribers = $this->newsletterSubscribers->paginate(
            ['search' => $request->string('search')->toString()],
            Pagination::perPage($request),
        );

        return AdminNewsletterSubscriberResource::collection($subscribers);
    }

    public function destroy(Request $request, NewsletterSubscriber $subscriber): JsonResponse
    {
        $email = $subscriber->email;
        $subscriberId = $subscriber->id;

        $this->newsletterSubscribers->delete($subscriber);

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_NEWSLETTER,
            ActivityLog::ACTION_DELETED,
            "Removed newsletter subscriber: {$email}",
            $request,
            ['email' => $email],
            NewsletterSubscriber::class,
            $subscriberId,
        );

        return response()->json([
            'message' => 'Subscriber removed successfully.',
        ]);
    }
}
