<?php

namespace Tests\Unit;

use App\Services\Bokun\BokunAvailabilityService;
use Tests\TestCase;

class BokunStartTimeResolveTest extends TestCase
{
    public function test_resolves_start_time_id_from_clock_time_on_date(): void
    {
        $service = app(BokunAvailabilityService::class);

        $availability = [
            'slots' => [
                [
                    'date' => '2026-11-01',
                    'start_time' => '06:00',
                    'start_time_id' => 918273,
                    'prices' => [
                        1423 => ['adult_cents' => 16328],
                    ],
                ],
            ],
        ];

        $resolved = $service->resolveStartTimeIdFromClockTime(
            $availability,
            '2026-11-01',
            '06:00',
            [918273],
            1423,
        );

        $this->assertSame(918273, $resolved);
    }
}
