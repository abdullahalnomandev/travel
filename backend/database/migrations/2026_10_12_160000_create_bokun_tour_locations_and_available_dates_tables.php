<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bokun_tour_locations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tour_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('bokun_id');
            $table->string('location');
            $table->timestamps();

            $table->unique(['tour_id', 'location']);
            $table->index(['bokun_id', 'location']);
        });

        Schema::create('bokun_tour_available_dates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tour_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('bokun_id');
            $table->date('date');
            $table->timestamps();

            $table->unique(['tour_id', 'date']);
            $table->index(['date', 'tour_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bokun_tour_available_dates');
        Schema::dropIfExists('bokun_tour_locations');
    }
};
