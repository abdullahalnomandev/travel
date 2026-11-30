<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Labelled transcript of the checkout questions the customer
            // answered, so the booking details survive outside Bókun.
            $table->json('bokun_answers')->nullable()->after('bokun_rate_id');
            $table->unsignedBigInteger('bokun_pickup_place_id')->nullable()->after('bokun_answers');
            $table->unsignedBigInteger('bokun_dropoff_place_id')->nullable()->after('bokun_pickup_place_id');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['bokun_answers', 'bokun_pickup_place_id', 'bokun_dropoff_place_id']);
        });
    }
};
