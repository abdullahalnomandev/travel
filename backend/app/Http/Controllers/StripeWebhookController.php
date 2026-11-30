<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Jobs\AbortBokunReservationJob;
use App\Mail\AdminOrderEventMail;
use App\Mail\PaymentRefundConfirmationMail;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\EmailNotificationService;
use App\Services\StripeCheckoutCompletionService;
use App\Services\OrderPaymentStatusService;
use App\Services\NotificationService;
use App\Services\StripePaymentSyncService;
use App\Services\WalletService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Mail;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;

class StripeWebhookController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly StripePaymentSyncService $stripePaymentSync,
        private readonly OrderPaymentStatusService $orderPaymentStatus,
        private readonly NotificationService $notifications,
        private readonly WalletService $vendorWallet,
        private readonly StripeCheckoutCompletionService $checkoutCompletion,
        private readonly EmailNotificationService $emailNotification,
    ) {}

    public function __invoke(Request $request): Response
    {
        $payload = $request->getContent();
        $signature = $request->header('Stripe-Signature');
        $secret = config('services.stripe.webhook_secret');

        try {
            $event = Webhook::constructEvent($payload, $signature, $secret);
        } catch (SignatureVerificationException) {
            return response('Invalid signature.', 400);
        } catch (\UnexpectedValueException) {
            return response('Invalid payload.', 400);
        }

        match ($event->type) {
            'checkout.session.completed' => $this->handleCheckoutCompleted($event->data->object),
            'checkout.session.expired' => $this->handleCheckoutExpired($event->data->object),
            'payment_intent.payment_failed' => $this->handlePaymentFailed($event->data->object),
            'charge.refunded' => $this->handleChargeRefunded($event->data->object),
            default => null,
        };

        return response('Webhook handled.', 200);
    }

    private function handleCheckoutCompleted(object $session): void
    {
        try {
            $order = $this->checkoutCompletion->completeFromSession($session, sendNotifications: true);
        } catch (\Throwable) {
            return;
        }

        $payment = $order->payment;

        $this->activityLog()->logSystem(
            ActivityLog::MODULE_PAYMENTS,
            ActivityLog::ACTION_PAID,
            "Payment received for order {$order->order_number}",
            ['order_number' => $order->order_number, 'amount' => $payment?->amount],
            Order::class,
            $order->id,
        );
    }

    private function handleCheckoutExpired(object $session): void
    {
        $orderId = $session->metadata->order_id ?? null;

        if (! $orderId) {
            return;
        }

        $order = Order::query()->find($orderId);

        if (! $order || $order->isPaid()) {
            return;
        }

        $order->update([
            'status' => Order::STATUS_CANCELLED,
            'cancelled_at' => now(),
        ]);

        $order->payment?->update([
            'status' => Payment::STATUS_FAILED,
            'stripe_metadata' => array_merge(
                (array) ($order->payment?->stripe_metadata ?? []),
                ['session_status' => 'expired']
            ),
        ]);

        if ($order->bokun_confirmation_code) {
            AbortBokunReservationJob::dispatch($order->id);
        }
    }

    private function handlePaymentFailed(object $paymentIntent): void
    {
        $payment = Payment::query()
            ->where('stripe_payment_intent_id', $paymentIntent->id)
            ->first();

        if (! $payment) {
            return;
        }

        $this->stripePaymentSync->syncFromPaymentIntent($payment, $paymentIntent);

        $payment->update(['status' => Payment::STATUS_FAILED]);
        $payment->order?->update(['status' => Order::STATUS_FAILED]);

        if ($payment->order?->bokun_confirmation_code) {
            AbortBokunReservationJob::dispatch($payment->order->id);
        }
    }

    private function handleChargeRefunded(object $charge): void
    {
        $payment = Payment::query()
            ->where('stripe_charge_id', $charge->id)
            ->first();

        if (! $payment || $payment->status === Payment::STATUS_REFUNDED) {
            return;
        }

        $refundAmount = (int) ($charge->amount_refunded ?? $payment->amount);
        $refundId = $charge->refunds->data[0]->id ?? null;

        $this->orderPaymentStatus->markRefunded($payment, $refundId, $refundAmount);

        $this->vendorWallet->debitFromRefund($payment->fresh(['order.tour']));
        $this->vendorWallet->debitAdminForRefund($payment->fresh(['order']), $refundAmount);
        $this->notifications->paymentRefunded($payment->fresh(['order']));

        // Send refund confirmation email to customer
        $order = $payment->order;
        if ($order && $this->emailNotification->shouldSendPaymentRefundConfirmationEmail($order->user)) {
            Mail::to($order->customer_email)->send(new PaymentRefundConfirmationMail($order, $refundAmount, 'bank_transfer'));
        }

        if ($order && $this->emailNotification->shouldSendAdminPaymentRefundEmail()) {
            $this->emailNotification->sendToAdmin(
                'payment_refund_confirmation',
                fn ($admin) => new AdminOrderEventMail($admin, $order, 'refunded'),
            );
        }

        $this->activityLog()->logSystem(
            ActivityLog::MODULE_PAYMENTS,
            ActivityLog::ACTION_REFUNDED,
            "Payment refunded for order {$order?->order_number}",
            ['order_number' => $order?->order_number, 'amount' => $refundAmount],
            Payment::class,
            $payment->id,
        );
    }
}
