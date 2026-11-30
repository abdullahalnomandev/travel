<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Tour;
use App\Models\TourOption;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderDashboardStatusTest extends TestCase
{
    use RefreshDatabase;

    private function paidOrder(): array
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_owner' => true,
            'permissions' => ['orders'],
        ]);

        $tour = Tour::query()->create([
            'title' => 'Tour',
            'slug' => 'status-tour',
            'location' => 'Rome',
            'category' => 'City',
            'description' => 'Test',
            'base_price' => 5000,
            'from_price' => 5000,
            'currency' => 'USD',
            'is_active' => true,
        ]);

        $option = TourOption::query()->create([
            'tour_id' => $tour->id,
            'name' => 'Standard',
            'price' => 5000,
            'currency' => 'USD',
            'is_active' => true,
        ]);

        $order = Order::query()->create([
            'order_number' => 'ORD-STATUS-TEST',
            'tour_id' => $tour->id,
            'tour_option_id' => $option->id,
            'tour_option_name' => $option->name,
            'customer_name' => 'Guest',
            'customer_email' => 'guest@example.com',
            'tour_title' => $tour->title,
            'tour_date' => now()->addWeek()->toDateString(),
            'tour_time' => '10:00',
            'adults' => 1,
            'children' => 0,
            'subtotal_amount' => 5000,
            'coupon_discount' => 0,
            'total_amount' => 5000,
            'commission_amount' => 0,
            'commission_percent' => null,
            'vendor_payable' => 0,
            'currency' => 'USD',
            'status' => Order::STATUS_ACTIVE,
            'paid_at' => now(),
        ]);

        Payment::query()->create([
            'order_id' => $order->id,
            'transaction_number' => 'TXN-STATUS',
            'status' => Payment::STATUS_PAID,
            'amount' => 5000,
            'currency' => 'USD',
            'paid_at' => now(),
        ]);

        return [$admin, $order];
    }

    public function test_admin_can_mark_order_complete(): void
    {
        [$admin, $order] = $this->paidOrder();

        $response = $this->actingAs($admin)->patchJson(
            '/api/admin/orders/'.$order->order_number.'/status',
            ['status' => 'Complete'],
        );

        $response->assertOk();
        $order->refresh();
        $this->assertSame(Order::STATUS_COMPLETE, $order->status);
        $this->assertNotNull($order->completed_at);
    }

    public function test_admin_can_cancel_draft_or_active_order(): void
    {
        [$admin, $order] = $this->paidOrder();
        $order->update(['status' => Order::STATUS_DRAFT, 'paid_at' => null]);

        $this->actingAs($admin)
            ->postJson('/api/admin/orders/'.$order->order_number.'/cancel')
            ->assertOk();

        $order->refresh();
        $this->assertSame(Order::STATUS_CANCELED, $order->status);

        $order->update(['status' => Order::STATUS_ACTIVE, 'paid_at' => now()]);
        $this->actingAs($admin)
            ->postJson('/api/admin/orders/'.$order->order_number.'/cancel')
            ->assertOk();

        $this->assertSame(Order::STATUS_CANCELED, $order->fresh()->status);
    }

    public function test_admin_cancel_with_refund_marks_payment_refunded(): void
    {
        [$admin, $order] = $this->paidOrder();

        $this->actingAs($admin)
            ->postJson('/api/admin/orders/'.$order->order_number.'/cancel', [
                'issue_refund' => true,
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Order canceled and refund processed.');

        $order->refresh();
        $this->assertSame(Order::STATUS_CANCELED, $order->status);
        $this->assertSame(Payment::STATUS_REFUNDED, $order->payment->fresh()->status);
    }
}
