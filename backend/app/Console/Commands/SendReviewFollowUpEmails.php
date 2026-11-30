<?php

namespace App\Console\Commands;

use App\Mail\OrderReadyForReviewMail;
use App\Models\Order;
use App\Services\EmailNotificationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class SendReviewFollowUpEmails extends Command
{
    protected $signature = 'reviews:send-follow-ups {--dry-run}';

    protected $description = 'Send review-request follow-up emails for completed orders that have not been reviewed yet (max 2 reminders, 7 days apart).';

    private const FIRST_REMINDER_AFTER_DAYS = 1;

    private const SECOND_REMINDER_AFTER_DAYS = 7;

    public function handle(EmailNotificationService $emailNotification): int
    {
        $dryRun = (bool) $this->option('dry-run');

        $firstBatch = Order::query()
            ->where('status', Order::STATUS_COMPLETED)
            ->where('review_reminder_count', 0)
            ->where('completed_at', '<=', now()->subDays(self::FIRST_REMINDER_AFTER_DAYS))
            ->whereDoesntHave('review')
            ->with('user')
            ->get();

        $secondBatch = Order::query()
            ->where('status', Order::STATUS_COMPLETED)
            ->where('review_reminder_count', 1)
            ->where('review_reminder_last_sent_at', '<=', now()->subDays(self::SECOND_REMINDER_AFTER_DAYS))
            ->whereDoesntHave('review')
            ->with('user')
            ->get();

        $sent = 0;

        foreach ($firstBatch as $order) {
            $sent += $this->sendReminder($order, 1, $emailNotification, $dryRun);
        }

        foreach ($secondBatch as $order) {
            $sent += $this->sendReminder($order, 2, $emailNotification, $dryRun);
        }

        if ($firstBatch->isEmpty() && $secondBatch->isEmpty()) {
            $this->info('No orders due for a review follow-up email.');
        } else {
            $this->info(($dryRun ? 'Would send' : 'Sent')." {$sent} review follow-up email(s).");
        }

        return self::SUCCESS;
    }

    private function sendReminder(Order $order, int $attempt, EmailNotificationService $emailNotification, bool $dryRun): int
    {
        if (! $emailNotification->shouldSendOrderReadyForReviewEmail($order->user)) {
            $this->line(" - skipped {$order->order_number} (attempt {$attempt}): notifications disabled");

            return 0;
        }

        if ($dryRun) {
            $this->line(" - would send attempt {$attempt} to {$order->customer_email} for order {$order->order_number}");

            return 1;
        }

        Mail::to($order->customer_email)->send(new OrderReadyForReviewMail($order, $attempt));

        $order->update([
            'review_reminder_count' => $attempt,
            'review_reminder_last_sent_at' => now(),
        ]);

        $this->info(" - sent attempt {$attempt} to {$order->customer_email} for order {$order->order_number}");

        return 1;
    }
}
