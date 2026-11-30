<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tour_options', function (Blueprint $table) {
            $table->unsignedInteger('min_per_booking')->default(1)->after('bokun_rate_id');
            $table->unsignedInteger('max_per_booking')->nullable()->after('min_per_booking');
        });
    }

    public function down(): void
    {
        Schema::table('tour_options', function (Blueprint $table) {
            $table->dropColumn(['min_per_booking', 'max_per_booking']);
        });
    }
};
