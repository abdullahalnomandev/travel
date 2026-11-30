<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Models\Payment;
use App\Jobs\AbortBokunReservationJob;
use App\Services\OrderPaymentStatusService;
use App\Services\Rapyd\RapydCheckoutCompletionService;
use App\Support\LocalConsoleTrace;
use App\Services\WalletService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class RapydWebhookController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly RapydCheckoutCompletionService $rapydCompletion,
        private readonly OrderPaymentStatusService $orderPaymentStatus,
        private readonly WalletService $wallet,
    ) {}

    public function __invoke(Request $request): Response
    {
        $rawBody = $request->getContent();
        $payload = $request->json()->all();

        if (! is_array($payload)) {
            LocalConsoleTrace::info('Invalid JSON payload', ['body_preview' => substr($rawBody, 0, 200)]);

            return response('Invalid payload.', 400);
        }

        $type = (string) ($payload['type'] ?? '');
        $data = is_array($payload['data'] ?? null) ? $payload['data'] : [];

        LocalConsoleTrace::info('Webhook received', [
            'type' => $type,
            'merchant_reference_id' => $data['merchant_reference_id'] ?? null,
            'payment_id' => $data['id'] ?? null,
            'paid' => $data['paid'] ?? null,
            'status' => $data['status'] ?? null,
        ]);

        if ($type === 'PAYMENT_SUCCEEDED') {
            if ($data !== []) {
                $order = $this->rapydCompletion->completeFromRapydPayment($data, sendNotifications: true);

                if ($order) {
                    $this->wallet->settlePaidOrder($order->fresh(['payment', 'tour']));

                    $this->activityLog()->logSystem(
                        ActivityLog::MODULE_PAYMENTS,
                        ActivityLog::ACTION_PAID,
                        "Rapyd payment received for order {$order->order_number}",
                        ['order_number' => $order->order_number, 'amount' => $order->payment?->amount],
                        Order::class,
                        $order->id,
                    );

                    LocalConsoleTrace::info('Order marked paid', [
                        'order_number' => $order->order_number,
                        'order_status' => $order->status,
                    ]);
                } else {
                    LocalConsoleTrace::info('PAYMENT_SUCCEEDED ignored (no matching order or not paid yet)', [
                        'merchant_reference_id' => $data['merchant_reference_id'] ?? null,
                    ]);
                }
            }
        } elseif (in_array($type, ['PAYMENT_CANCELED', 'PAYMENT_CANCELLED'], true)) {
            $this->handlePaymentCanceled($data);
        } elseif (in_array($type, ['REFUND_COMPLETED', 'REFUND_SUCCEEDED', 'PAYMENT_REFUNDED'], true)) {
            $this->handleRefundCompleted($data);
        } else {
            LocalConsoleTrace::info('Event type not handled (acknowledged)', ['type' => $type]);
        }

        LocalConsoleTrace::info('Responding 200 Webhook handled.');

        return response('Webhook handled.', 200);
    }

    /**
     * @param  array<string, mixed>  $paymentData
     */
    private function handlePaymentCanceled(array $paymentData): void
    {
        $merchantReference = (string) ($paymentData['merchant_reference_id'] ?? '');
        $order = $merchantReference !== ''
            ? Order::query()->where('order_number', $merchantReference)->first()
            : null;

        if (! $order || $order->isPaid()) {
            return;
        }

        $payment = $order->payment;

        if ($payment && $payment->payment_method === 'rapyd' && $payment->status === Payment::STATUS_PENDING) {
            $payment->update([
                'status' => Payment::STATUS_FAILED,
                'stripe_metadata' => array_merge((array) ($payment->stripe_metadata ?? []), [
                    'rapyd_payment_id' => $paymentData['id'] ?? null,
                    'rapyd_status' => $paymentData['status'] ?? 'CAN',
                ]),
            ]);
        }

        if (Order::normalizeStatus((string) $order->status) !== Order::STATUS_DRAFT) {
            return;
        }

        $order->update([
            'status' => Order::STATUS_CANCELED,
            'cancelled_at' => now(),
        ]);

        if ($order->bokun_confirmation_code) {
            AbortBokunReservationJob::dispatch($order->id);
        }
    }

    /**
     * @param  array<string, mixed>  $refundData
     */
    private function handleRefundCompleted(array $refundData): void
    {
        $refundId = (string) ($refundData['id'] ?? '');

        if ($refundId === '') {
            return;
        }

        $payment = $this->paymentForRapydRefundEvent($refundData);

        if (! $payment || $payment->status === Payment::STATUS_REFUNDED) {
            return;
        }

        $amountCents = null;

        if (isset($refundData['amount']) && is_numeric($refundData['amount'])) {
            $amountCents = (int) round(((float) $refundData['amount']) * 100);
        }

        $this->orderPaymentStatus->markRefunded($payment, $refundId, $amountCents);

        LocalConsoleTrace::info('Rapyd refund recorded', [
            'refund_id' => $refundId,
            'order_number' => $payment->order?->order_number,
        ]);
    }

    /**
     * @param  array<string, mixed>  $refundData
     */
    private function paymentForRapydRefundEvent(array $refundData): ?Payment
    {
        $merchantReference = (string) ($refundData['merchant_reference_id'] ?? '');

        if ($merchantReference !== '' && str_contains($merchantReference, '-ref-')) {
            $orderNumber = explode('-ref-', $merchantReference, 2)[0];
            $order = Order::query()->where('order_number', $orderNumber)->first();
            $payment = $order?->payment;

            if ($payment && $payment->payment_method === 'rapyd') {
                return $payment;
            }
        }

        $rapydPaymentId = (string) ($refundData['payment'] ?? $refundData['payment_id'] ?? '');

        if ($rapydPaymentId !== '') {
            return Payment::query()
                ->where('payment_method', 'rapyd')
                ->where('stripe_metadata->rapyd_payment_id', $rapydPaymentId)
                ->latest('id')
                ->first();
        }

        return null;
    }
}
