<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bokun_tour_locations', function (Blueprint $table) {
            $table->unsignedBigInteger('bokun_pickup_place_id')->nullable()->after('bokun_id');
            $table->index('bokun_pickup_place_id');
        });
    }

    public function down(): void
    {
        Schema::table('bokun_tour_locations', function (Blueprint $table) {
            $table->dropIndex(['bokun_pickup_place_id']);
            $table->dropColumn('bokun_pickup_place_id');
        });
    }
};
