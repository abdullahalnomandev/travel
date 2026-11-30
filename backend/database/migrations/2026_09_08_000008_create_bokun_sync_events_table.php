<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Append-only progress log for a sync run — what the modal streams to the vendor.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bokun_sync_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sync_run_id')->constrained('bokun_sync_runs')->cascadeOnDelete();
            $table->string('level', 10)->default('info');
            $table->string('stage', 20)->nullable();
            $table->string('message');
            $table->json('context')->nullable();
            $table->timestamp('created_at')->nullable();

            $table->index(['sync_run_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bokun_sync_events');
    }
};
