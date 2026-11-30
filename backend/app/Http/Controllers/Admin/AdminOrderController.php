<?php

namespace App\Http\Controllers\Admin;



use App\Http\Controllers\Controller;
use App\Jobs\FulfillOrderJob;
use App\Support\OrderDashboardStatus;
use App\Support\OrderProductKind;
use App\Support\PaymentDashboardStatus;
use App\Support\Pagination;
use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Resources\AdminOrderDetailResource;
use App\Http\Resources\AdminOrderResource;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Models\Payment;
use App\Services\CouponService;
use App\Services\NotificationService;
use App\Services\OrderPaymentStatusService;
use App\Services\Rapyd\RapydPaymentCancelService;
use App\Services\StripeRefundService;
use App\Services\TicketPdfService;
use App\Services\TourFavoriteService;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminOrderController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly OrderPaymentStatusService $orderPaymentStatus,
        private readonly TourFavoriteService $tourFavorites,
        private readonly TicketPdfService $ticketPdf,
        private readonly NotificationService $notifications,
        private readonly WalletService $wallet,
        private readonly CouponService $coupons,
        private readonly StripeRefundService $stripeRefund,
        private readonly RapydPaymentCancelService $rapydPaymentCancel,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $orders = Order::query()
            ->with(['payment', 'tour.bokunAccount:id,name'])
            ->when($request->filled('status') && $request->string('status')->toString() !== 'All orders', function ($query) use ($request) {
                $canonical = OrderDashboardStatus::labelToDb($request->string('status')->toString());
                $values = OrderDashboardStatus::dbValuesForFilter($canonical);
                $query->whereIn('status', $values);
            })
            ->when($request->filled('payment_status') && $request->string('payment_status')->toString() !== 'All payments', function ($query) use ($request) {
                $label = $request->string('payment_status')->toString();

                if (strtolower($label) === 'unpaid') {
                    $query->whereHas('payment', fn ($paymentQuery) => $paymentQuery->whereIn(
                        'status',
                        PaymentDashboardStatus::unpaidDbStatuses()
                    ));

                    return;
                }

                $paymentStatus = PaymentDashboardStatus::labelToDb($label);

                if ($paymentStatus) {
                    $query->whereHas('payment', fn ($paymentQuery) => $paymentQuery->where('status', $paymentStatus));
                }
            })
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = trim($request->string('search')->toString());

                if ($search === '') {
                    return;
                }

                $like = '%'.$search.'%';

                $query->where(function ($builder) use ($like) {
                    $builder->where('order_number', 'like', $like)
                        ->orWhere('customer_name', 'like', $like)
                        ->orWhere('customer_email', 'like', $like)
                        ->orWhere('customer_phone', 'like', $like)
                        ->orWhere('tour_title', 'like', $like)
                        ->orWhere('tour_location', 'like', $like)
                        ->orWhere('tour_option_name', 'like', $like)
                        ->orWhereHas('payment', function ($paymentQuery) use ($like) {
                            $paymentQuery->where('transaction_number', 'like', $like);
                        });
                });
            })
            ->when($request->filled('date_from'), function ($query) use ($request) {
                $query->whereDate('tour_date', '>=', $request->date('date_from'));
            })
            ->when($request->filled('date_to'), function ($query) use ($request) {
                $query->whereDate('tour_date', '<=', $request->date('date_to'));
            })
            ->when(
                $request->filled('product_kind')
                    && OrderProductKind::isValidFilter($request->string('product_kind')->toString())
                    && $request->string('product_kind')->toString() !== OrderProductKind::ALL,
                function ($query) use ($request) {
                    OrderProductKind::apply($query, $request->string('product_kind')->toString());
                }
            )
            ->latest()
            ->paginate(Pagination::perPage($request));

        $orders->setCollection(
            $orders->getCollection()->map(function (Order $order) {
                $this->wallet->reconcileOrderPayment($order);

                return $order->fresh(['payment', 'tour.bokunAccount:id,name']);
            })
        );

        return AdminOrderResource::collection($orders);
    }

    public function show(Order $order): AdminOrderDetailResource|JsonResponse
    {
        $order->load(['payment', 'tour', 'coupon']);
        $this->wallet->reconcileOrderPayment($order);
        $order->refresh();
        $order->load(['payment', 'tour', 'coupon']);

        return new AdminOrderDetailResource($order);
    }

    public function update(Request $request, Order $order): JsonResponse
    {
        return response()->json([
            'message' => 'Manual order edits are not allowed.',
        ], 403);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(OrderDashboardStatus::editableLabels())],
        ]);

        $status = OrderDashboardStatus::labelToDb($validated['status']);

        $updates = ['status' => $status];

        if ($status === Order::STATUS_ACTIVE && ! $order->paid_at) {
            $updates['paid_at'] = now();
        }

        if ($status === Order::STATUS_CANCELED && ! $order->cancelled_at) {
            $updates['cancelled_at'] = now();
        }

        if ($status === Order::STATUS_COMPLETE && ! $order->completed_at) {
            $updates['completed_at'] = now();
        }

        $order->update($updates);
        $this->orderPaymentStatus->syncPaymentForOrderStatus($order->fresh(), $status);

        return response()->json([
            'message' => 'Order status updated.',
            'order' => new AdminOrderResource($order->fresh()->load(['payment', 'tour.bokunAccount:id,name'])),
        ]);
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:2000'],
            'issue_refund' => ['sometimes', 'boolean'],
        ]);

        $current = Order::normalizeStatus((string) $order->status);

        if (in_array($current, [Order::STATUS_CANCELED, Order::STATUS_COMPLETE], true)) {
            return response()->json([
                'message' => 'This order is already closed.',
            ], 422);
        }

        $payment = $order->payment;

        if ($payment && $payment->status === Payment::STATUS_PENDING && $payment->payment_method === 'rapyd') {
            $this->rapydPaymentCancel->cancelUnpaidPayment($payment);
            $payment = $payment->fresh();
        }

        $order->update([
            'status' => Order::STATUS_CANCELED,
            'cancelled_at' => now(),
            'cancellation_initiated_by' => 'admin',
            'cancellation_reason' => $validated['reason'] ?? null,
        ]);

        $this->orderPaymentStatus->syncPaymentForOrderStatus($order->fresh(), Order::STATUS_CANCELED);

        $refunded = false;
        $issueRefund = (bool) ($validated['issue_refund'] ?? false);

        if ($issueRefund) {
            $payment = $order->fresh(['payment'])->payment;

            if ($payment && $payment->status === Payment::STATUS_PAID) {
                $this->stripeRefund->refund($payment, $request->user());
                $refunded = true;

                $payment = $payment->fresh();

                $this->activityLog()->log(
                    $request->user(),
                    ActivityLog::MODULE_PAYMENTS,
                    ActivityLog::ACTION_REFUNDED,
                    "Refunded payment while canceling order {$order->order_number}",
                    $request,
                    [
                        'order_number' => $order->order_number,
                        'transaction_number' => $payment->transaction_number,
                    ],
                    Payment::class,
                    $payment->id,
                );
            }
        }

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_ORDERS,
            ActivityLog::ACTION_STATUS_CHANGE,
            "Canceled order {$order->order_number}",
            $request,
            ['order_number' => $order->order_number, 'refunded' => $refunded],
            Order::class,
            $order->id,
        );

        $this->notifications->orderCancelled($order->fresh(['payment', 'tour']), $request->user());

        return response()->json([
            'message' => $refunded
                ? 'Order canceled and refund processed.'
                : 'Order canceled.',
            'order' => new AdminOrderResource($order->fresh()->load(['payment', 'tour.bokunAccount:id,name'])),
        ]);
    }

    public function destroy(Order $order): JsonResponse
    {
        if ($order->ticket_pdf_path && Storage::disk('local')->exists($order->ticket_pdf_path)) {
            Storage::disk('local')->delete($order->ticket_pdf_path);
        }

        $orderNumber = $order->order_number;
        $orderId = $order->id;

        $order->delete();

        $this->activityLog()->log(
            request()->user(),
            ActivityLog::MODULE_ORDERS,
            ActivityLog::ACTION_DELETED,
            "Deleted order {$orderNumber}",
            request(),
            ['order_number' => $orderNumber],
            Order::class,
            $orderId,
        );

        return response()->json([
            'message' => 'Order deleted successfully.',
        ]);
    }

    public function invoice(Order $order)
    {
        $order->load('payment');

        return response()->view('orders.invoice', [
            'order' => $order,
            'payment' => $order->payment,
        ]);
    }

    public function downloadTicket(Order $order): BinaryFileResponse|JsonResponse
    {
        if (! $order->isPaid()) {
            return response()->json(['message' => 'Order is not paid yet.'], 402);
        }

        if (! $order->fulfilled_at) {
            FulfillOrderJob::dispatchSync($order->id);
            $order->refresh();
        }

        try {
            $this->ticketPdf->refreshForOrder($order->fresh());
            $order->refresh();
        } catch (\Throwable) {
            return response()->json(['message' => 'Ticket not available yet.'], 404);
        }

        if (! $order->ticket_pdf_path || ! Storage::disk('local')->exists($order->ticket_pdf_path)) {
            return response()->json(['message' => 'Ticket not available yet.'], 404);
        }

        return Storage::disk('local')->download(
            $order->ticket_pdf_path,
            'ticket-'.$order->order_number.'.pdf'
        );
    }

}
