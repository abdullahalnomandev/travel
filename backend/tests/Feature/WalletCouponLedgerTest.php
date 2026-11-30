<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Tour;
use App\Models\TourOption;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use App\Services\OrderPaymentStatusService;
use App\Services\WalletService;
use Database\Seeders\AdminAccountsSeeder;
use Database\Seeders\DemoOrdersSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WalletCouponLedgerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_wallet_credits_product_price_debits_coupon_and_refund(): void
    {
        $this->seed([AdminAccountsSeeder::class, DemoOrdersSeeder::class]);

        $owner = User::query()->where('is_owner', true)->firstOrFail();
        $adminWallet = Wallet::query()->where('user_id', $owner->id)->where('type', 'admin')->firstOrFail();

        $order = Order::query()->where('order_number', 'DEMO-ORD-1001')->firstOrFail();
        $payment = $order->payment;

        $this->assertSame(DemoOrdersSeeder::SUBTOTAL_CENTS, (int) WalletTransaction::query()
            ->where('wallet_id', $adminWallet->id)
            ->where('reference_id', $payment->id)
            ->where('category', WalletTransaction::CATEGORY_PAYMENT_RECEIVED)
            ->value('amount'));

        $this->assertSame(
            WalletTransaction::STATUS_PENDING,
            WalletTransaction::query()
                ->where('wallet_id', $adminWallet->id)
                ->where('reference_id', $payment->id)
                ->where('category', WalletTransaction::CATEGORY_PAYMENT_RECEIVED)
                ->value('status'),
        );

        $couponDebit = WalletTransaction::query()
            ->where('wallet_id', $adminWallet->id)
            ->where('reference_id', $payment->id)
            ->where('category', WalletTransaction::CATEGORY_COUPON_DISCOUNT)
            ->first();

        $this->assertNotNull($couponDebit);
        $this->assertSame(DemoOrdersSeeder::COUPON_CENTS, (int) $couponDebit->amount);
        $this->assertStringContainsString('TEST123', (string) $couponDebit->description);

        $refundedOrder = Order::query()->where('order_number', 'DEMO-ORD-1002')->firstOrFail();
        $refundPayment = $refundedOrder->payment;

        $refundDebit = WalletTransaction::query()
            ->where('wallet_id', $adminWallet->id)
            ->where('reference_id', $refundPayment->id)
            ->where('category', WalletTransaction::CATEGORY_REFUND_PAYOUT)
            ->first();

        $this->assertNotNull($refundDebit);
        $this->assertSame(DemoOrdersSeeder::TOTAL_CENTS, (int) $refundDebit->amount);
    }

    public function test_marking_order_refunded_from_admin_syncs_wallet_debit(): void
    {
        $this->seed([AdminAccountsSeeder::class]);

        $owner = User::query()->where('is_owner', true)->firstOrFail();

        $tour = Tour::query()->create([
            'title' => 'Wallet tour',
            'slug' => 'wallet-tour',
            'location' => 'Rome',
            'category' => 'City',
            'description' => 'Test',
            'base_price' => 2600,
            'from_price' => 2600,
            'currency' => 'USD',
            'is_active' => true,
        ]);

        $option = TourOption::query()->create([
            'tour_id' => $tour->id,
            'name' => 'Standard',
            'price' => 2600,
            'currency' => 'USD',
            'is_active' => true,
        ]);

        $coupon = Coupon::query()->create([
            'code' => 'TEST123',
            'type' => Coupon::TYPE_FIXED,
            'value' => 300,
            'created_by' => $owner->id,
        ]);

        $order = Order::query()->create([
            'order_number' => 'TEST-WALLET-1',
            'tour_id' => $tour->id,
            'tour_option_id' => $option->id,
            'customer_name' => 'Test',
            'customer_email' => 'test@example.com',
            'tour_title' => $tour->title,
            'tour_option_name' => $option->name,
            'tour_date' => now()->addWeek(),
            'tour_time' => '09:00',
            'unit_price' => 2600,
            'guest_count' => 1,
            'subtotal_amount' => 2600,
            'coupon_id' => $coupon->id,
            'coupon_snapshot' => ['code' => 'TEST123', 'scope' => 'admin', 'type' => 'fixed', 'value' => 300],
            'coupon_discount' => 300,
            'total_amount' => 2300,
            'commission_percent' => 0,
            'commission_amount' => 0,
            'vendor_payable' => 0,
            'currency' => 'USD',
            'status' => Order::STATUS_ACTIVE,
            'paid_at' => now(),
        ]);

        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'transaction_number' => 'TXN-TEST-WALLET-1',
            'amount' => 2300,
            'currency' => 'USD',
            'status' => Payment::STATUS_PAID,
            'paid_at' => now(),
        ]);

        app(WalletService::class)->creditFromPayment($payment->fresh(['order']));

        app(OrderPaymentStatusService::class)->markRefunded($payment->fresh(['order']));

        $adminWallet = Wallet::query()->where('user_id', $owner->id)->where('type', 'admin')->firstOrFail();

        $this->assertSame(0, $adminWallet->fresh()->balance);
    }
}
