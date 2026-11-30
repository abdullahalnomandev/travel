<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Models\Payment;
use App\Services\StripeRefundService;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AdminRefundRequestController extends Controller
{
    use LogsActivity;

    public function __construct(private readonly StripeRefundService $stripeRefundService) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->filled('status')
            ? strtolower($request->string('status')->toString())
            : 'pending';

        if ($status === 'all') {
            $status = null;
        }

        $search = trim($request->string('search')->toString());

        $baseQuery = Order::query()
            ->with(['payment'])
            ->where('status', Order::STATUS_CANCELED)
            ->where('cancellation_initiated_by', 'customer');

        $stats = [
            'pending' => (clone $baseQuery)->whereHas('payment', function ($q) {
                $q->where('status', Payment::STATUS_PAID)
                    ->where(function ($paymentQuery) {
                        $paymentQuery
                            ->whereNull('stripe_metadata->refund_review->status')
                            ->orWhere('stripe_metadata->refund_review->status', '!=', 'rejected');
                    });
            })->count(),
            'approved' => (clone $baseQuery)->whereHas('payment', fn ($q) => $q->where('status', Payment::STATUS_REFUNDED))->count(),
            'rejected' => (clone $baseQuery)->whereHas('payment', fn ($q) => $q->refundReviewRejected())->count(),
        ];

        $query = clone $baseQuery;

        if ($status === 'pending') {
            $query->whereHas('payment', function ($q) {
                $q->where('status', Payment::STATUS_PAID)
                    ->where(function ($paymentQuery) {
                        $paymentQuery
                            ->whereNull('stripe_metadata->refund_review->status')
                            ->orWhere('stripe_metadata->refund_review->status', '!=', 'rejected');
                    });
            });
        } elseif ($status === 'approved') {
            $query->whereHas('payment', fn ($q) => $q->where('status', Payment::STATUS_REFUNDED));
        } elseif ($status === 'rejected') {
            $query->whereHas('payment', fn ($q) => $q->refundReviewRejected());
        }

        if ($search !== '') {
            $like = '%'.$search.'%';
            $query->where(function ($orderQuery) use ($like) {
                $orderQuery->where('order_number', 'like', $like)
                    ->orWhere('tour_title', 'like', $like)
                    ->orWhere('customer_name', 'like', $like)
                    ->orWhere('customer_email', 'like', $like);
            });
        }

        $paginator = $query->latest('cancelled_at')->paginate(Pagination::perPage($request));

        $data = collect($paginator->items())->map(function (Order $order) {
            return $this->refundRequestRow($order);
        });

        return response()->json([
            'data' => $data,
            'stats' => $stats,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ]);
    }

    public function approve(Request $request, Order $order): JsonResponse
    {
        $payment = $this->pendingRefundPayment($order);

        $payment->clearRefundReview();

        $payment = $this->stripeRefundService->refund($payment, $request->user());

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_PAYMENTS,
            ActivityLog::ACTION_REFUNDED,
            "Approved refund for order {$order->order_number}",
            $request,
            ['order_number' => $order->order_number, 'transaction_number' => $payment->transaction_number],
            Payment::class,
            $payment->id,
        );

        return response()->json([
            'message' => 'Refund approved and processed.',
            'data' => $this->refundRequestRow($order->fresh(['payment'])),
        ]);
    }

    public function reject(Request $request, Order $order): JsonResponse
    {
        $payment = $this->pendingRefundPayment($order);

        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $payment->markRefundReviewRejected($validated['admin_note'] ?? null);

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_ORDERS,
            ActivityLog::ACTION_REJECTED,
            "Rejected refund for order {$order->order_number}",
            $request,
            ['order_number' => $order->order_number],
            Order::class,
            $order->id,
        );

        return response()->json([
            'message' => 'Refund request rejected.',
            'data' => $this->refundRequestRow($order->fresh(['payment'])),
        ]);
    }

    private function pendingRefundPayment(Order $order): Payment
    {
        if (Order::normalizeStatus((string) $order->status) !== Order::STATUS_CANCELED) {
            throw ValidationException::withMessages([
                'order' => 'Only canceled bookings can be reviewed for refund.',
            ]);
        }

        if ($order->cancellation_initiated_by !== 'customer') {
            throw ValidationException::withMessages([
                'order' => 'This order does not have a customer refund request.',
            ]);
        }

        $payment = $order->payment;

        if (! $payment || $payment->status !== Payment::STATUS_PAID) {
            throw ValidationException::withMessages([
                'payment' => 'There is no paid payment awaiting refund for this order.',
            ]);
        }

        if ($payment->isRefundReviewRejected()) {
            throw ValidationException::withMessages([
                'payment' => 'This refund request was already rejected.',
            ]);
        }

        return $payment;
    }

    /**
     * @return array<string, mixed>
     */
    private function refundRequestRow(Order $order): array
    {
        $payment = $order->payment;

        $refundAmount = null;
        if ($payment && in_array($payment->status, [Payment::STATUS_PAID, Payment::STATUS_REFUNDED], true)) {
            $cents = $payment->status === Payment::STATUS_REFUNDED
                ? (int) ($payment->refund_amount ?? $payment->amount)
                : (int) $payment->amount;
            $refundAmount = round($cents / 100, 2);
        }

        $rowStatus = match (true) {
            $payment?->status === Payment::STATUS_REFUNDED => 'approved',
            $payment?->isRefundReviewRejected() => 'rejected',
            $payment?->status === Payment::STATUS_PAID => 'pending',
            default => 'none',
        };

        $reviewMeta = is_array($payment?->stripe_metadata['refund_review'] ?? null)
            ? $payment->stripe_metadata['refund_review']
            : null;

        return [
            'id' => $order->id,
            'payment_id' => $payment?->transaction_number,
            'status' => $rowStatus,
            'status_label' => match ($rowStatus) {
                'pending' => 'Refund pending',
                'approved' => 'Refunded',
                'rejected' => 'Rejected',
                default => 'No payment',
            },
            'reason' => $order->cancellation_reason,
            'admin_note' => is_array($reviewMeta) ? ($reviewMeta['admin_note'] ?? null) : null,
            'submitted_at' => $order->cancelled_at?->toIso8601String(),
            'reviewed_at' => match ($rowStatus) {
                'approved' => $payment?->refunded_at?->toIso8601String() ?? $payment?->updated_at?->toIso8601String(),
                'rejected' => is_array($reviewMeta) ? ($reviewMeta['rejected_at'] ?? null) : null,
                default => null,
            },
            'order_number' => $order->order_number,
            'tour_title' => $order->tour_title,
            'tour_date' => $order->tour_date?->format('Y-m-d'),
            'tour_time' => $order->tour_time,
            'customer_name' => $order->customer_name,
            'customer_email' => $order->customer_email,
            'initiated_by' => $order->cancellation_initiated_by ?? 'customer',
            'currency' => $order->currency ?? $payment?->currency,
            'refund_amount' => $refundAmount,
            'payment_status' => $payment?->admin_status_label,
        ];
    }
}
