<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Mail\NewPartnershipInquiryMail;
use App\Models\ActivityLog;
use App\Models\PartnershipInquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class PartnershipController extends Controller
{
    use LogsActivity;

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'operation_country' => ['required', 'string', 'max:255'],
            'portfolio_link' => ['nullable', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:50'],
            'email' => ['required', 'email', 'max:255'],
            'message' => ['required', 'string', 'max:300'],
        ]);

        $inquiry = PartnershipInquiry::query()->create([
            ...$validated,
            'status' => PartnershipInquiry::STATUS_OPEN,
        ]);

        $recipient = config('services.partnerships.recipient_email');

        if ($recipient) {
            Mail::to($recipient)->send(new NewPartnershipInquiryMail($inquiry));
        }

        $this->activityLog()->log(
            $request->user('sanctum'),
            ActivityLog::MODULE_MESSAGES,
            ActivityLog::ACTION_CREATED,
            "New travel agent/affiliate inquiry from {$validated['name']}",
            $request,
            ['email' => $validated['email'], 'name' => $validated['name']],
            PartnershipInquiry::class,
            $inquiry->id,
        );

        return response()->json([
            'message' => 'Thank you! Your partnership inquiry has been sent. We will get back to you shortly.',
            'data' => [
                'id' => $inquiry->id,
            ],
        ], 201);
    }
}
