<?php

namespace Tests\Unit;

use App\Services\Bokun\BokunTourSyncService;
use ReflectionMethod;
use Tests\TestCase;

class BokunPricingCategorySyncTest extends TestCase
{
    public function test_sync_merges_rate_categories_and_preserves_default_from_api(): void
    {
        $service = app(BokunTourSyncService::class);
        $method = new ReflectionMethod(BokunTourSyncService::class, 'extractPricingCategories');
        $method->setAccessible(true);

        $categories = $method->invoke($service, [
            'pricingCategories' => [
                [
                    'id' => 1096634,
                    'title' => 'Adult (0 - 120)',
                    'ticketCategory' => 'ADULT',
                    'defaultCategory' => true,
                ],
                [
                    'id' => 1254919,
                    'title' => 'Child (0 - 12)',
                    'ticketCategory' => 'CHILD',
                ],
            ],
            'rates' => [
                [
                    'id' => 1001,
                    'pricingCategoryIds' => [1254926],
                    'pricingCategories' => [
                        [
                            'id' => 1254926,
                            'title' => 'Group Private ( 8 Pax )',
                            'ticketCategory' => 'GROUP',
                            'groupSize' => 8,
                        ],
                    ],
                ],
            ],
        ]);

        $this->assertCount(3, $categories);

        $default = collect($categories)->firstWhere('id', 1096634);
        $this->assertNotNull($default);
        $this->assertTrue($default['defaultCategory']);

        $group = collect($categories)->firstWhere('id', 1254926);
        $this->assertSame('Group Private ( 8 Pax )', $group['title']);
        $this->assertSame(8, $group['groupSize']);
    }
}
