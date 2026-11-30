<?php

namespace Tests\Unit;

use App\Services\Bokun\BokunBookingAmount;
use PHPUnit\Framework\TestCase;

class BokunBookingAmountTest extends TestCase
{
    public function test_reads_total_unpaid_from_booking(): void
    {
        $cents = BokunBookingAmount::unpaidCents([
            'booking' => [
                'totalUnpaid' => 38.16,
            ],
        ], 'USD');

        $this->assertSame(3816, $cents);
    }

    public function test_reads_customer_invoice_total_due(): void
    {
        $cents = BokunBookingAmount::unpaidCents([
            'booking' => [
                'customerInvoice' => [
                    'totalDue' => 38.16,
                ],
            ],
        ], 'USD');

        $this->assertSame(3816, $cents);
    }
}
