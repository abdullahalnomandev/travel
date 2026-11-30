<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * One row per synchronisation run. The backend is the source of truth for sync
 * progress, so the UI can recover the live state after a refresh or reconnect.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bokun_sync_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('triggered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('trigger', 20)->default('manual');
            $table->string('status', 20)->default('queued');

            $table->string('current_stage', 20)->nullable();
            $table->string('current_operation')->nullable();
            $table->string('current_item')->nullable();

            $table->unsignedInteger('total_items')->nullable();
            $table->unsignedInteger('items_discovered')->default(0);
            $table->unsignedInteger('items_processed')->default(0);
            $table->unsignedInteger('items_created')->default(0);
            $table->unsignedInteger('items_updated')->default(0);
            $table->unsignedInteger('items_skipped')->default(0);
            $table->unsignedInteger('items_failed')->default(0);

            $table->json('checkpoint')->nullable();

            $table->text('error_message')->nullable();
            $table->json('error_context')->nullable();

            $table->timestamp('queued_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamp('stop_requested_at')->nullable();
            $table->timestamp('last_heartbeat_at')->nullable();

            $table->unsignedBigInteger('active_sync_lock')->nullable();

            $table->timestamps();

            $table->unique('active_sync_lock');
            $table->index(['status', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bokun_sync_runs');
    }
};
