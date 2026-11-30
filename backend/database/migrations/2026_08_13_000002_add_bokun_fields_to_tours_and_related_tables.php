<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tour_options', function (Blueprint $table) {
            $table->unsignedBigInteger('bokun_rate_id')->nullable()->after('is_active');
            $table->index('bokun_rate_id');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('bokun_confirmation_code')->nullable()->after('coupon_code');
            $table->unsignedBigInteger('bokun_booking_id')->nullable()->after('bokun_confirmation_code');
            $table->string('bokun_status', 20)->nullable()->after('bokun_booking_id');
            $table->unsignedBigInteger('bokun_start_time_id')->nullable()->after('bokun_status');
            $table->unsignedBigInteger('bokun_rate_id')->nullable()->after('bokun_start_time_id');
            $table->timestamp('bokun_reserved_at')->nullable()->after('bokun_rate_id');
            $table->timestamp('bokun_confirmed_at')->nullable()->after('bokun_reserved_at');

            $table->index('bokun_confirmation_code');
            $table->index('bokun_status');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['bokun_confirmation_code']);
            $table->dropIndex(['bokun_status']);
            $table->dropColumn([
                'bokun_confirmation_code',
                'bokun_booking_id',
                'bokun_status',
                'bokun_start_time_id',
                'bokun_rate_id',
                'bokun_reserved_at',
                'bokun_confirmed_at',
            ]);
        });

        Schema::table('tour_options', function (Blueprint $table) {
            $table->dropIndex(['bokun_rate_id']);
            $table->dropColumn('bokun_rate_id');
        });
    }
};
