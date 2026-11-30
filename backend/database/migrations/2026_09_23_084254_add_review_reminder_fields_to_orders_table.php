<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->unsignedTinyInteger('review_reminder_count')->default(0)->after('completed_at');
            $table->timestamp('review_reminder_last_sent_at')->nullable()->after('review_reminder_count');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['review_reminder_count', 'review_reminder_last_sent_at']);
        });
    }
};
