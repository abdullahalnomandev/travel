<?php

namespace App\Console\Commands;

use App\Models\Payment;
use App\Services\StripeCheckoutCompletionService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class SyncPendingStripePaymentsCommand extends Command
{
    protected $signature = 'orders:sync-pending-stripe-payments {--dry-run}';

    protected $description = 'Mark orders paid when Stripe Checkout sessions completed but webhooks were missed.';

    public function handle(StripeCheckoutCompletionService $completion): int
    {
        $payments = Payment::query()
            ->where('status', Payment::STATUS_PENDING)
            ->where('payment_method', 'stripe')
            ->whereNotNull('stripe_session_id')
            ->where('created_at', '>=', now()->subDays(14))
            ->with('order')
            ->get();

        if ($payments->isEmpty()) {
            $this->info('No pending Stripe payments to check.');

            return self::SUCCESS;
        }

        $completed = 0;

        foreach ($payments as $payment) {
            $sessionId = $payment->stripe_session_id;

            if ($this->option('dry-run')) {
                $this->line("Would check session {$sessionId} (order {$payment->order?->order_number})");
                continue;
            }

            try {
                $order = $completion->completeFromSessionId($sessionId);
                if ($order->isPaid()) {
                    $completed++;
                    $this->info("Paid order {$order->order_number} from session {$sessionId}.");
                }
            } catch (\Throwable $e) {
                Log::debug('Stripe session sync skipped', [
                    'session_id' => $sessionId,
                    'message' => $e->getMessage(),
                ]);
            }
        }

        $this->info("Synced {$completed} payment(s).");

        return self::SUCCESS;
    }
}
