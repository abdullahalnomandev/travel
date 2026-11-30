<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->json('coupon_snapshot')->nullable()->after('coupon_id');
        });

        $this->backfillCouponSnapshots();

        Schema::table('orders', function (Blueprint $table) {
            $table->renameColumn('discount_amount', 'coupon_discount');
            $table->dropColumn('coupon_code');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('coupon_code')->nullable()->after('coupon_id');
            $table->renameColumn('coupon_discount', 'discount_amount');
        });

        DB::table('orders')
            ->whereNotNull('coupon_snapshot')
            ->orderBy('id')
            ->chunkById(100, function ($orders): void {
                foreach ($orders as $order) {
                    $snapshot = json_decode($order->coupon_snapshot, true);

                    if (! is_array($snapshot)) {
                        continue;
                    }

                    DB::table('orders')
                        ->where('id', $order->id)
                        ->update([
                            'coupon_code' => $snapshot['code'] ?? null,
                        ]);
                }
            });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('coupon_snapshot');
        });
    }

    private function backfillCouponSnapshots(): void
    {
        DB::table('orders')
            ->orderBy('id')
            ->chunkById(100, function ($orders): void {
                foreach ($orders as $order) {
                    $hasLegacyCoupon = $order->coupon_code !== null
                        || $order->coupon_id !== null
                        || (int) $order->discount_amount > 0;

                    if (! $hasLegacyCoupon) {
                        continue;
                    }

                    $couponRow = $order->coupon_id
                        ? DB::table('coupons')->where('id', $order->coupon_id)->first()
                        : null;

                    if ($couponRow) {
                        $scope = $couponRow->vendor_id === null ? 'admin' : 'vendor';

                        $snapshot = [
                            'id' => (int) $couponRow->id,
                            'code' => $couponRow->code,
                            'type' => $couponRow->type,
                            'value' => (int) $couponRow->value,
                            'scope' => $scope,
                            'vendor_id' => $couponRow->vendor_id !== null ? (int) $couponRow->vendor_id : null,
                            'min_purchase' => (int) $couponRow->min_purchase,
                        ];
                    } elseif ($order->coupon_code) {
                        $snapshot = [
                            'code' => $order->coupon_code,
                        ];
                    } else {
                        continue;
                    }

                    DB::table('orders')
                        ->where('id', $order->id)
                        ->update(['coupon_snapshot' => json_encode($snapshot)]);
                }
            });
    }
};
