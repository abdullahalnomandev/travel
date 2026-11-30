<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tour_options', function (Blueprint $table) {
            $table->json('bokun_start_time_ids')->nullable()->after('bokun_rate_id');
            $table->json('bokun_pricing_category_ids')->nullable()->after('bokun_start_time_ids');
        });
    }

    public function down(): void
    {
        Schema::table('tour_options', function (Blueprint $table) {
            $table->dropColumn(['bokun_start_time_ids', 'bokun_pricing_category_ids']);
        });
    }
};
