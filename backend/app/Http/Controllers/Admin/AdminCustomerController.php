<?php

namespace App\Http\Controllers\Admin;


use App\Http\Controllers\Controller;
use App\Support\Pagination;
use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Resources\AdminCustomerResource;
use App\Models\ActivityLog;
use App\Models\User;
use App\Services\AdminCustomerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminCustomerController extends Controller
{
    use LogsActivity;

    public function __construct(private readonly AdminCustomerService $customerService) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $customers = $this->customerService->paginate([
            'search' => trim($request->string('search')->toString()),
            'status' => $request->string('status')->toString(),
            'role' => $request->string('role')->toString(),
        ], Pagination::perPage($request));

        return AdminCustomerResource::collection($customers);
    }

    public function stats(): JsonResponse
    {
        return response()->json([
            'data' => $this->customerService->stats(),
        ]);
    }

    public function show(Request $request, string $customer): AdminCustomerResource|JsonResponse
    {
        if (is_numeric($customer)) {
            $user = User::query()
                ->where('role', 'user')
                ->find($customer);

            if ($user) {
                $data = $this->customerService->findByUser($user);

                if ($data) {
                    return new AdminCustomerResource($data);
                }
            }
        }

        if (str_starts_with($customer, 'email:')) {
            $email = base64_decode(substr($customer, 6), true);

            if ($email) {
                $data = $this->customerService->findByEmail($email);

                if ($data) {
                    return new AdminCustomerResource($data);
                }
            }
        }

        return response()->json(['message' => 'Customer not found.'], 404);
    }

    public function updateStatus(Request $request, User $customer): JsonResponse
    {
        if ($customer->role !== 'user') {
            return response()->json(['message' => 'Customer not found.'], 404);
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:Active,Blocked'],
        ]);

        $nextStatus = $validated['status'] ?? ($customer->status === 'Blocked' ? 'Active' : 'Blocked');

        $customer->update(['status' => $nextStatus]);

        $data = $this->customerService->findByUser($customer->fresh());

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_CUSTOMERS,
            ActivityLog::ACTION_STATUS_CHANGE,
            $nextStatus === 'Blocked'
                ? "Blocked customer {$customer->name}"
                : "Unblocked customer {$customer->name}",
            $request,
            ['customer_id' => $customer->id, 'status' => $nextStatus],
            User::class,
            $customer->id,
        );

        return response()->json([
            'message' => $nextStatus === 'Blocked' ? 'Customer blocked.' : 'Customer unblocked.',
            'data' => new AdminCustomerResource($data),
        ]);
    }
}
