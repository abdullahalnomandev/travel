<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tour_reviews', function (Blueprint $table) {
            $table->string('customer_avatar')->nullable()->after('customer_email');
            $table->date('reviewed_at')->nullable()->after('comment');
            $table->string('source_name')->nullable()->after('reviewed_at');
            $table->string('source_url', 2048)->nullable()->after('source_name');
            $table->string('source_logo')->nullable()->after('source_url');
            $table->boolean('is_admin_managed')->default(false)->after('is_flagged');
        });

        Schema::table('tour_reviews', function (Blueprint $table) {
            $table->string('customer_email')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('tour_reviews', function (Blueprint $table) {
            $table->dropColumn([
                'customer_avatar',
                'reviewed_at',
                'source_name',
                'source_url',
                'source_logo',
                'is_admin_managed',
            ]);
        });
    }
};
