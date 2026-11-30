<?php

namespace App\Http\Controllers\Admin;


use App\Http\Controllers\Controller;
use App\Support\Pagination;
use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Resources\AdminPaymentResource;
use App\Models\ActivityLog;
use App\Models\Payment;
use App\Services\StripeRefundService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminPaymentController extends Controller
{
    use LogsActivity;

    public function __construct(private readonly StripeRefundService $stripeRefundService) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $payments = $this->baseQuery()
            ->when($request->filled('status') && $request->string('status')->toString() !== 'All Statuses', function ($query) use ($request) {
                $query->where('status', $this->mapAdminStatusToDb($request->string('status')->toString()));
            })
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = trim($request->string('search')->toString());
                $like = '%'.$search.'%';

                $query->where(function ($builder) use ($like) {
                    $builder->where('transaction_number', 'like', $like)
                        ->orWhereHas('order', function ($orderQuery) use ($like) {
                            $orderQuery->where('order_number', 'like', $like)
                                ->orWhere('customer_name', 'like', $like)
                                ->orWhere('customer_email', 'like', $like);
                        });
                });
            })
            ->when($request->filled('date_from'), function ($query) use ($request) {
                $query->whereDate('created_at', '>=', $request->date('date_from'));
            })
            ->when($request->filled('date_to'), function ($query) use ($request) {
                $query->whereDate('created_at', '<=', $request->date('date_to'));
            })
            ->latest()
            ->paginate(Pagination::perPage($request));

        return AdminPaymentResource::collection($payments);
    }

    public function stats(): JsonResponse
    {
        $base = $this->baseQuery();

        return response()->json([
            'data' => [
                'total_revenue' => round((clone $base)->where('status', Payment::STATUS_PAID)->sum('amount') / 100, 2),
                'pending_amount' => round((clone $base)->where('status', Payment::STATUS_PENDING)->sum('amount') / 100, 2),
                'refunded_amount' => round((clone $base)->where('status', Payment::STATUS_REFUNDED)->sum('amount') / 100, 2),
                'failed_count' => (clone $base)->where('status', Payment::STATUS_FAILED)->count(),
            ],
        ]);
    }

    public function show(Payment $payment): AdminPaymentResource|JsonResponse
    {
        if (! $this->isAdminOwnedPayment($payment)) {
            return response()->json(['message' => 'Payment not found.'], 404);
        }

        $payment->load('order');

        return new AdminPaymentResource($payment);
    }

    public function refund(Request $request, Payment $payment): JsonResponse
    {
        if (! $this->isAdminOwnedPayment($payment)) {
            return response()->json(['message' => 'Payment not found.'], 404);
        }

        $payment = $this->stripeRefundService->refund($payment, $request->user());
        $payment->load('order');

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_PAYMENTS,
            ActivityLog::ACTION_REFUNDED,
            "Refunded payment for order {$payment->order?->order_number}",
            $request,
            ['transaction_number' => $payment->transaction_number, 'order_number' => $payment->order?->order_number],
            Payment::class,
            $payment->id,
        );

        return response()->json([
            'message' => 'Payment refunded successfully.',
            'data' => new AdminPaymentResource($payment),
        ]);
    }

    private function baseQuery()
    {
        return Payment::query()
            ->whereHas('order', fn ($query) => $query->forAdminDashboard())
            ->with('order');
    }

    private function isAdminOwnedPayment(Payment $payment): bool
    {
        $payment->loadMissing('order');

        if ($payment->order === null) {
            return false;
        }

        return Payment::query()
            ->whereKey($payment->id)
            ->forAdminDashboard()
            ->exists();
    }

    private function mapAdminStatusToDb(string $status): string
    {
        return match (strtolower($status)) {
            'paid' => Payment::STATUS_PAID,
            'pending' => Payment::STATUS_PENDING,
            'failed' => Payment::STATUS_FAILED,
            'refunded' => Payment::STATUS_REFUNDED,
            default => strtolower($status),
        };
    }
}
