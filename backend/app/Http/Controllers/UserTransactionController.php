<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class UserTransactionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $status = $request->filled('status')
            ? strtolower($request->string('status')->toString())
            : 'all';

        $payments = Payment::query()
            ->whereHas('order', fn ($query) => $query->forUser($user))
            ->with(['order'])
            ->latest()
            ->get();

        $rows = $payments
            ->flatMap(fn (Payment $payment) => $this->transactionRows($payment))
            ->sortByDesc('date')
            ->values();

        if ($status !== 'all') {
            $rows = $rows->filter(
                fn (array $row) => ($row['display_status'] ?? '') === $status
            )->values();
        }

        $perPage = Pagination::perPage($request);
        $page = max(1, (int) $request->input('page', 1));
        $total = $rows->count();
        $slice = $rows->slice(($page - 1) * $perPage, $perPage)->values();

        $paginator = new LengthAwarePaginator(
            $slice,
            $total,
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()],
        );

        return response()->json([
            'data' => $slice,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'per_page' => $paginator->perPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function transactionRows(Payment $payment): array
    {
        $order = $payment->order;
        $orderCanceled = $order && Order::normalizeStatus((string) $order->status) === Order::STATUS_CANCELED;
        $customerCanceled = $orderCanceled && $order->cancellation_initiated_by === 'customer';

        $base = [
            'order_number' => $order?->order_number,
            'tour_title' => $order?->tour_title,
            'currency' => $payment->currency,
            'payment_method' => $payment->payment_method,
            'method_label' => $payment->display_method,
            'card_brand' => $payment->card_brand,
            'card_last4' => $payment->card_last4,
            'transaction_number' => $payment->transaction_number,
        ];

        $rows = [];

        if ($payment->status !== Payment::STATUS_PENDING) {
            $paymentDisplayStatus = match ($payment->status) {
                Payment::STATUS_PAID, Payment::STATUS_REFUNDED => 'paid',
                Payment::STATUS_FAILED => 'failed',
                default => 'failed',
            };

            $rows[] = array_merge($base, [
                'id' => 'payment-'.$payment->id,
                'type' => 'payment',
                'display_status' => $paymentDisplayStatus,
                'status' => $payment->status,
                'amount' => round($payment->amount / 100, 2),
                'receipt_url' => $payment->receipt_url,
                'date' => ($payment->paid_at ?? $payment->created_at)?->toIso8601String(),
            ]);
        }

        if ($payment->status === Payment::STATUS_REFUNDED) {
            $rows[] = array_merge($base, [
                'id' => 'refund-'.$payment->id,
                'type' => 'refund',
                'display_status' => 'refunded',
                'status' => 'refunded',
                'amount' => round(($payment->refund_amount ?? $payment->amount) / 100, 2),
                'receipt_url' => null,
                'date' => ($payment->refunded_at ?? $payment->updated_at)?->toIso8601String(),
            ]);
        } elseif ($payment->status === Payment::STATUS_PAID && $customerCanceled) {
            $refundDisplay = $payment->isRefundReviewRejected() ? 'refund_rejected' : 'refund_pending';

            $rows[] = array_merge($base, [
                'id' => 'refund-request-'.$order->id,
                'type' => 'refund',
                'display_status' => $refundDisplay,
                'status' => $refundDisplay,
                'amount' => round($payment->amount / 100, 2),
                'receipt_url' => null,
                'date' => ($order->cancelled_at ?? $order->updated_at)?->toIso8601String(),
            ]);
        }

        return $rows;
    }
}
