<?php

namespace App\Http\Controllers\Admin;


use App\Http\Controllers\Controller;
use App\Support\Pagination;
use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Resources\CouponResource;
use App\Models\ActivityLog;
use App\Models\Coupon;
use App\Services\CouponManagementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminCouponController extends Controller
{
    use LogsActivity;

    public function __construct(private readonly CouponManagementService $couponManagement) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $coupons = $this->couponManagement->paginate(null, [
            'search' => $request->string('search')->toString(),
            'status' => $request->string('status')->toString(),
            'type' => $request->string('type')->toString(),
        ], Pagination::perPage($request));

        return CouponResource::collection($coupons);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'type' => ['required', 'string', 'in:Percentage,Fixed Amount'],
            'value' => ['required', 'numeric', 'min:0.01'],
            'minPurchase' => ['nullable', 'numeric', 'min:0'],
            'usageLimit' => ['required', 'integer', 'min:1'],
            'expiry' => ['nullable', 'date'],
            'status' => ['nullable', 'string', 'in:Active,Scheduled,Disabled'],
        ]);

        $coupon = $this->couponManagement->create(null, (int) $request->user()->id, $validated);

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_COUPONS,
            ActivityLog::ACTION_CREATED,
            "Created coupon {$coupon->code}",
            $request,
            ['code' => $coupon->code],
            Coupon::class,
            $coupon->id,
        );

        return response()->json([
            'message' => 'Coupon created.',
            'data' => new CouponResource($coupon),
        ], 201);
    }

    public function update(Request $request, Coupon $coupon): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'max:50'],
            'type' => ['sometimes', 'string', 'in:Percentage,Fixed Amount'],
            'value' => ['sometimes', 'numeric', 'min:0.01'],
            'minPurchase' => ['nullable', 'numeric', 'min:0'],
            'usageLimit' => ['required', 'integer', 'min:1'],
            'expiry' => ['nullable', 'date'],
            'status' => ['nullable', 'string', 'in:Active,Scheduled,Disabled'],
        ]);

        $coupon = $this->couponManagement->update($coupon, null, $validated);

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_COUPONS,
            ActivityLog::ACTION_UPDATED,
            "Updated coupon {$coupon->code}",
            $request,
            ['code' => $coupon->code],
            Coupon::class,
            $coupon->id,
        );

        return response()->json([
            'message' => 'Coupon updated.',
            'data' => new CouponResource($coupon),
        ]);
    }

    public function destroy(Request $request, Coupon $coupon): JsonResponse
    {
        $code = $coupon->code;
        $couponId = $coupon->id;

        $this->couponManagement->delete($coupon, null);

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_COUPONS,
            ActivityLog::ACTION_DELETED,
            "Deleted coupon {$code}",
            $request,
            ['code' => $code],
            Coupon::class,
            $couponId,
        );

        return response()->json([
            'message' => 'Coupon deleted.',
        ]);
    }
}
