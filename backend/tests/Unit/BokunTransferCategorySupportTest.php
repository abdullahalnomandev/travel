<?php

namespace Tests\Unit;

use App\Support\BokunTransferCategorySupport;
use PHPUnit\Framework\TestCase;

class BokunTransferCategorySupportTest extends TestCase
{
    public function test_collects_category_keys_from_string_list(): void
    {
        $keys = BokunTransferCategorySupport::collectCategoryKeys([
            'activityCategories' => [
                'DAY_TRIPS_AND_EXCURSIONS',
                'TRANSFERS_AND_GROUND_TRANSPORT',
            ],
        ]);

        $this->assertContains('TRANSFERS_AND_GROUND_TRANSPORT', $keys);
        $this->assertContains('DAY_TRIPS_AND_EXCURSIONS', $keys);
    }

    public function test_detects_transfer_category_in_activity(): void
    {
        $this->assertTrue(BokunTransferCategorySupport::activityHasTransferCategory([
            'activityCategories' => ['TRANSFERS_AND_GROUND_TRANSPORT'],
        ]));
    }
}
