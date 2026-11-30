<?php

namespace App\Http\Controllers\Admin;


use App\Http\Controllers\Controller;
use App\Support\Pagination;
use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Resources\AdminSupportMessageResource;
use App\Mail\SupportMessageReplyMail;
use App\Models\ActivityLog;
use App\Models\SupportMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class AdminSupportMessageController extends Controller
{
    use LogsActivity;

    public function index(Request $request): AnonymousResourceCollection
    {
        $messages = SupportMessage::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = trim($request->string('search')->toString());
                $like = '%'.$search.'%';

                $query->where(function ($builder) use ($like) {
                    $builder->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('subject', 'like', $like)
                        ->orWhere('message', 'like', $like);
                });
            })
            ->when($request->filled('status') && $request->string('status')->toString() !== 'All Status', function ($query) use ($request) {
                $status = $request->string('status')->toString();

                if ($status === 'Unread') {
                    $query->where('is_read', false);
                } elseif ($status === 'Open') {
                    $query->where('status', SupportMessage::STATUS_OPEN);
                } elseif ($status === 'Resolved') {
                    $query->where('status', SupportMessage::STATUS_RESOLVED);
                }
            })
            ->latest()
            ->paginate(Pagination::perPage($request));

        return AdminSupportMessageResource::collection($messages)->additional([
            'stats' => [
                'unread_count' => SupportMessage::query()->where('is_read', false)->count(),
                'open_count' => SupportMessage::query()
                    ->where('status', SupportMessage::STATUS_OPEN)
                    ->count(),
            ],
        ]);
    }

    public function show(SupportMessage $supportMessage): AdminSupportMessageResource
    {
        if (! $supportMessage->is_read) {
            $supportMessage->update(['is_read' => true]);
            $supportMessage->refresh();
        }

        return new AdminSupportMessageResource($supportMessage);
    }

    public function reply(Request $request, SupportMessage $supportMessage): JsonResponse
    {
        $validated = $request->validate([
            'reply' => ['required', 'string', 'max:5000'],
            'mark_resolved' => ['sometimes', 'boolean'],
        ]);

        $updates = [
            'admin_reply' => $validated['reply'],
            'replied_at' => now(),
            'replied_by' => $request->user()->id,
            'is_read' => true,
        ];

        if ($validated['mark_resolved'] ?? false) {
            $updates['status'] = SupportMessage::STATUS_RESOLVED;
        }

        $supportMessage->update($updates);

        Mail::to($supportMessage->email)->send(
            new SupportMessageReplyMail($supportMessage->fresh())
        );

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_MESSAGES,
            ActivityLog::ACTION_UPDATED,
            "Replied to support message from {$supportMessage->name}",
            $request,
            ['message_id' => $supportMessage->id, 'email' => $supportMessage->email],
            SupportMessage::class,
            $supportMessage->id,
        );

        return response()->json([
            'message' => 'Reply sent successfully.',
            'data' => new AdminSupportMessageResource($supportMessage->fresh()),
        ]);
    }

    public function updateStatus(Request $request, SupportMessage $supportMessage): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['Open', 'Resolved'])],
        ]);

        $supportMessage->update([
            'status' => $validated['status'] === 'Resolved'
                ? SupportMessage::STATUS_RESOLVED
                : SupportMessage::STATUS_OPEN,
        ]);

        return response()->json([
            'message' => 'Message status updated.',
            'data' => new AdminSupportMessageResource($supportMessage->fresh()),
        ]);
    }
}
