<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserOrderResource;
use App\Jobs\FulfillOrderJob;
use App\Models\Order;
use App\Models\Payment;
use App\Services\NotificationService;
use App\Services\OrderPaymentStatusService;
use App\Services\Rapyd\RapydPaymentCancelService;
use App\Support\Pagination;
use Carbon\CarbonInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

class UserOrderController extends Controller
{
    public function __construct(
        private readonly OrderPaymentStatusService $orderPaymentStatus,
        private readonly NotificationService $notifications,
        private readonly RapydPaymentCancelService $rapydPaymentCancel,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();

        $orders = Order::query()
            ->forUser($user)
            ->with(['payment', 'tour'])
            ->when($request->filled('status') && $request->string('status')->toString() !== 'All', function ($query) use ($request) {
                $filter = strtolower($request->string('status')->toString());

                $dbStatus = match ($filter) {
                    'draft', 'pending' => Order::STATUS_DRAFT,
                    'active', 'confirmed', 'paid' => Order::STATUS_ACTIVE,
                    'complete', 'completed', 'refunded' => Order::STATUS_COMPLETE,
                    'canceled', 'cancelled' => Order::STATUS_CANCELED,
                    default => Order::normalizeStatus($filter),
                };

                $query->where('status', $dbStatus);
            })
            ->latest()
            ->paginate(Pagination::perPage($request));

        $orders->through(fn (Order $order) => $this->ensureFulfilled($order));

        return UserOrderResource::collection($orders);
    }

    public function show(Request $request, Order $order): UserOrderResource|JsonResponse
    {
        if (! $this->userOwnsOrder($request, $order)) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $order = $this->ensureFulfilled($order);

        $order->load(['payment', 'tour']);

        return (new UserOrderResource($order))->additional([
            'ticket_url' => $this->ticketUrlIfAvailable($order),
            'ticket_download_url' => $this->ticketUrlIfAvailable($order, download: true),
            'payment' => $order->payment ? [
                'status' => $order->payment->status,
                'method' => $order->payment->payment_method,
                'transaction_number' => $order->payment->transaction_number,
                'paid_at' => $order->payment->paid_at?->toIso8601String(),
            ] : null,
            'cancellation' => $this->customerCancellationPayload($order),
        ]);
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        if (! $this->userOwnsOrder($request, $order)) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:2000'],
        ]);

        if (! $this->canCustomerCancelOnline($order)) {
            return response()->json([
                'message' => 'This booking can no longer be cancelled online.',
            ], 422);
        }

        $payment = $order->payment;

        if ($payment && $payment->status === Payment::STATUS_PENDING && $payment->payment_method === 'rapyd') {
            $this->rapydPaymentCancel->cancelUnpaidPayment($payment);
        }

        $order->update([
            'status' => Order::STATUS_CANCELED,
            'cancelled_at' => now(),
            'cancellation_initiated_by' => 'customer',
            'cancellation_reason' => $validated['reason'] ?? null,
        ]);

        $order = $order->fresh(['payment', 'tour']);

        $this->orderPaymentStatus->syncPaymentForOrderStatus($order, Order::STATUS_CANCELED);
        $this->notifications->orderCancelled($order, $request->user());

        $order = $order->fresh(['payment']);

        return response()->json([
            'message' => 'Your booking has been canceled. Contact support if you need a refund.',
            'data' => new UserOrderResource($order),
            'cancellation' => $this->customerCancellationPayload($order),
        ]);
    }

    private function ensureFulfilled(Order $order): Order
    {
        if ($order->isPaid() && ! $order->fulfilled_at) {
            FulfillOrderJob::dispatchSync($order->id);
            $order->refresh();
        }

        return $order;
    }

    private function userOwnsOrder(Request $request, Order $order): bool
    {
        $user = $request->user();

        if ($order->user_id && $order->user_id === $user->id) {
            return true;
        }

        return strtolower($order->customer_email) === strtolower($user->email);
    }

    private function ticketUrlIfAvailable(Order $order, bool $download = false): ?string
    {
        if (! $order->isPaid()
            || ! $order->ticket_pdf_path
            || ! Storage::disk('local')->exists($order->ticket_pdf_path)) {
            return null;
        }

        $parameters = ['order' => $order->order_number];

        if ($download) {
            $parameters['download'] = 1;
        }

        return URL::temporarySignedRoute(
            'orders.ticket.view',
            now()->addDay(),
            $parameters
        );
    }

    private function canCustomerCancelOnline(Order $order): bool
    {
        $status = Order::normalizeStatus((string) $order->status);

        if (! in_array($status, [Order::STATUS_DRAFT, Order::STATUS_ACTIVE], true)) {
            return false;
        }

        $deadline = $this->customerCancellationDeadline($order);

        return $deadline !== null && $deadline->isFuture();
    }

    private function customerCancellationDeadline(Order $order): ?CarbonInterface
    {
        $starts = $this->tourStartsAt($order);

        if ($starts === null) {
            return null;
        }

        $hours = $this->cancellationHoursForOrder($order);

        if ($hours <= 0) {
            return $starts->copy();
        }

        return $starts->copy()->subHours($hours);
    }

    private function cancellationHoursForOrder(Order $order): int
    {
        if ($order->cancellation_hours !== null) {
            return max(0, (int) $order->cancellation_hours);
        }

        $order->loadMissing('tour');

        if ($order->tour?->cancellation_time !== null) {
            return max(0, (int) $order->tour->cancellation_time);
        }

        return 24;
    }

    private function tourStartsAt(Order $order): ?CarbonInterface
    {
        if (! $order->tour_date) {
            return null;
        }

        $date = $order->tour_date->format('Y-m-d');
        $time = trim((string) ($order->tour_time ?? ''));

        if ($this->isUnspecifiedTourTime($time)) {
            return $order->tour_date->copy()->endOfDay();
        }

        try {
            return Carbon::parse("{$date} {$time}");
        } catch (\Throwable) {
            return $order->tour_date->copy()->endOfDay();
        }
    }

    private function isUnspecifiedTourTime(string $time): bool
    {
        if ($time === '') {
            return true;
        }

        $normalized = strtolower($time);

        return in_array($normalized, ['00:00', '00:00:00', '0:00', '0:00:00'], true)
            || preg_match('/^0?0:00(?::00)?$/', $normalized) === 1;
    }

    /**
     * @return array<string, mixed>
     */
    private function customerCancellationPayload(Order $order): array
    {
        $order->loadMissing(['payment']);

        $starts = $this->tourStartsAt($order);
        $deadline = $this->customerCancellationDeadline($order);
        $payment = $order->payment;
        $paymentStatus = $payment?->status;
        $orderStatus = Order::normalizeStatus((string) $order->status);

        $refundStep = 'none';

        if ($orderStatus === Order::STATUS_CANCELED) {
            if ($paymentStatus === Payment::STATUS_REFUNDED) {
                $refundStep = 'refunded';
            } elseif ($paymentStatus === Payment::STATUS_PAID) {
                $refundStep = $payment?->isRefundReviewRejected() ? 'rejected' : 'under_review';
            }
        }

        $refundAmount = $payment && in_array($paymentStatus, [Payment::STATUS_PAID, Payment::STATUS_REFUNDED], true)
            ? round((int) ($paymentStatus === Payment::STATUS_REFUNDED
                ? ($payment->refund_amount ?? $payment->amount)
                : $payment->amount) / 100, 2)
            : null;

        return [
            'can_cancel' => $this->canCustomerCancelOnline($order),
            'tour_starts_at' => $starts?->toIso8601String(),
            'cancellation_deadline_at' => $deadline?->toIso8601String(),
            'cancellation_deadline_label' => $deadline?->format('M j, Y, h:i A'),
            'request' => null,
            'refund' => [
                'step' => $refundStep,
                'amount' => $refundAmount,
                'currency' => $order->currency,
            ],
        ];
    }
}
