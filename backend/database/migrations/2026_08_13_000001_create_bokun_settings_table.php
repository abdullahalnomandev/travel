<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bokun_settings', function (Blueprint $table) {
            $table->id();
            $table->string('access_key')->nullable();
            $table->text('secret_key')->nullable();
            // Platform-wide Bókun config (single row, id = 1). Active when both keys are set.
            $table->string('currency', 3)->default('EUR');
            $table->timestamp('last_synced_at')->nullable();
            $table->string('last_sync_status', 20)->nullable();
            $table->text('last_sync_error')->nullable();
            $table->unsignedInteger('last_sync_created')->default(0);
            $table->unsignedInteger('last_sync_updated')->default(0);
            $table->json('last_sync_new_tour_ids')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bokun_settings');
    }
};
