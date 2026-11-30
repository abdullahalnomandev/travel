<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tour_timeline_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tour_id')->constrained()->cascadeOnDelete();
            $table->string('event_type', 40);
            $table->string('actor_type', 20)->default('system');
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name')->nullable();
            $table->text('message')->nullable();
            $table->json('metadata')->nullable();
            $table->string('visibility', 20)->default('all');
            $table->timestamps();

            $table->index(['tour_id', 'id']);
            $table->index('event_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tour_timeline_events');
    }
};
