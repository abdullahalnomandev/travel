<?php

namespace Database\Seeders;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Tour;
use App\Models\TourOption;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\OrderPaymentStatusService;
use App\Services\WalletService;
use Illuminate\Database\Seeder;

class DemoOrdersSeeder extends Seeder
{
    public const COUPON_CODE = 'TEST123';

    /** Product price $26.00 */
    public const SUBTOTAL_CENTS = 2600;

    /** Admin coupon discount $3.00 */
    public const COUPON_CENTS = 300;

    /** Customer paid $23.00 */
    public const TOTAL_CENTS = 2300;

    public function run(): void
    {
        $admin = User::query()->where('email', 'admin@example.com')->where('is_owner', true)->first();

        if (! $admin) {
            $this->command?->warn('Platform owner (admin@example.com) not found. Run AdminAccountsSeeder first.');

            return;
        }

        $tour = Tour::query()->with('options')->first();

        if (! $tour) {
            $tour = Tour::query()->create([
                'title' => 'Demo Museum Ticket',
                'slug' => 'demo-museum-ticket',
                'location' => 'Amsterdam',
                'category' => 'Museum',
                'description' => 'Demo tour for seeded orders.',
                'base_price' => self::SUBTOTAL_CENTS,
                'from_price' => self::SUBTOTAL_CENTS,
                'currency' => 'USD',
                'is_active' => true,
            ]);
        }

        /** @var TourOption|null $option */
        $option = $tour->options()->first();

        if (! $option) {
            $option = TourOption::query()->create([
                'tour_id' => $tour->id,
                'name' => 'Standard entry',
                'price' => self::SUBTOTAL_CENTS,
                'currency' => 'USD',
                'duration' => '2 hours',
                'is_active' => true,
            ]);
        }

        $coupon = Coupon::query()->updateOrCreate(
            ['code' => self::COUPON_CODE],
            [
                'vendor_id' => null,
                'created_by' => $admin->id,
                'type' => Coupon::TYPE_FIXED,
                'value' => self::COUPON_CENTS,
                'min_purchase' => 0,
                'usage_limit' => null,
                'used_count' => 0,
                'is_disabled' => false,
            ],
        );

        $couponSnapshot = [
            'id' => $coupon->id,
            'code' => $coupon->code,
            'type' => $coupon->type,
            'value' => $coupon->value,
            'scope' => 'admin',
            'vendor_id' => null,
            'min_purchase' => 0,
        ];

        $wallet = app(WalletService::class);
        $paymentStatus = app(OrderPaymentStatusService::class);

        $this->seedOrder(
            orderNumber: 'DEMO-ORD-1001',
            status: Order::STATUS_ACTIVE,
            tour: $tour,
            option: $option,
            coupon: $coupon,
            couponSnapshot: $couponSnapshot,
            wallet: $wallet,
            paymentStatusService: $paymentStatus,
            applyRefundLedger: false,
        );

        $this->seedOrder(
            orderNumber: 'DEMO-ORD-1002',
            status: Order::STATUS_COMPLETE,
            tour: $tour,
            option: $option,
            coupon: $coupon,
            couponSnapshot: $couponSnapshot,
            wallet: $wallet,
            paymentStatusService: $paymentStatus,
            applyRefundLedger: true,
        );

        $this->seedOrder(
            orderNumber: 'DEMO-ORD-1003',
            status: Order::STATUS_ACTIVE,
            tour: $tour,
            option: $option,
            coupon: null,
            couponSnapshot: null,
            wallet: $wallet,
            paymentStatusService: $paymentStatus,
            applyRefundLedger: false,
            subtotalCents: self::SUBTOTAL_CENTS,
            couponCents: 0,
            totalCents: self::SUBTOTAL_CENTS,
        );

        $this->command?->info('Demo orders seeded: DEMO-ORD-1001 (active + TEST123), DEMO-ORD-1002 (complete, payment refunded + TEST123), DEMO-ORD-1003 (active, no coupon).');
    }

    /**
     * @param  array<string, mixed>|null  $couponSnapshot
     */
    private function seedOrder(
        string $orderNumber,
        string $status,
        Tour $tour,
        TourOption $option,
        ?Coupon $coupon,
        ?array $couponSnapshot,
        WalletService $wallet,
        OrderPaymentStatusService $paymentStatusService,
        bool $applyRefundLedger,
        int $subtotalCents = self::SUBTOTAL_CENTS,
        int $couponCents = self::COUPON_CENTS,
        int $totalCents = self::TOTAL_CENTS,
    ): void {
        $order = Order::query()->updateOrCreate(
            ['order_number' => $orderNumber],
            [
                'tour_id' => $tour->id,
                'tour_option_id' => $option->id,
                'tour_slug' => $tour->slug,
                'customer_name' => 'Demo Customer',
                'customer_email' => 'demo.customer@example.com',
                'customer_phone' => '+1 555 0100',
                'tour_title' => $tour->title,
                'tour_location' => $tour->location,
                'tour_image' => $tour->image,
                'tour_description' => $tour->description,
                'tour_option_name' => $option->name,
                'tour_option_description' => $option->description,
                'tour_duration' => $option->duration,
                'tour_date' => now()->addDays(14)->toDateString(),
                'tour_time' => '10:00',
                'adults' => 1,
                'children' => 0,
                'unit_price' => $subtotalCents,
                'guest_count' => 1,
                'subtotal_amount' => $subtotalCents,
                'coupon_id' => $coupon?->id,
                'coupon_snapshot' => $couponSnapshot,
                'coupon_discount' => $couponCents,
                'total_amount' => $totalCents,
                'commission_percent' => 0,
                'commission_amount' => 0,
                'vendor_payable' => 0,
                'currency' => 'USD',
                'status' => $status,
                'paid_at' => $status !== Order::STATUS_DRAFT ? now()->subDays(2) : null,
                'cancelled_at' => $status === Order::STATUS_COMPLETE ? now()->subDay() : null,
                'completed_at' => $status === Order::STATUS_COMPLETE ? now()->subDay() : null,
                'fulfilled_at' => in_array($status, [Order::STATUS_ACTIVE, Order::STATUS_COMPLETE], true) ? now()->subDays(2) : null,
            ],
        );

        $payment = Payment::query()->updateOrCreate(
            ['order_id' => $order->id],
            [
                'transaction_number' => 'TXN-'.$orderNumber,
                'amount' => $totalCents,
                'currency' => 'USD',
                'status' => Payment::STATUS_PAID,
                'payment_method' => 'card',
                'card_brand' => 'visa',
                'card_last4' => '4242',
                'paid_at' => now()->subDays(2),
                'refunded_at' => null,
                'refund_amount' => null,
            ],
        );

        WalletTransaction::query()
            ->where('reference_type', Payment::class)
            ->where('reference_id', $payment->id)
            ->delete();

        $wallet->creditFromPayment($payment->fresh(['order']));

        if ($applyRefundLedger) {
            $paymentStatusService->markRefunded($payment->fresh(['order']));
        }
    }
}
