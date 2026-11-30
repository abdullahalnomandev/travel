<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tours', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('location')->nullable();
            $table->text('location_description')->nullable();
            $table->string('category')->nullable();
            $table->unsignedBigInteger('category_id')->nullable();
            $table->string('duration')->nullable();
            $table->unsignedSmallInteger('cancellation_time')->default(24);
            $table->unsignedInteger('max_guests')->nullable();
            $table->unsignedInteger('min_age')->default(0);
            $table->text('description')->nullable();
            $table->text('tour_plan_intro')->nullable();
            $table->json('tour_plan')->nullable();
            $table->json('map_points')->nullable();
            $table->json('highlights')->nullable();
            $table->json('included_items')->nullable();
            $table->text('image')->nullable();
            $table->string('video_url', 500)->nullable();
            $table->unsignedInteger('base_price')->default(0);
            $table->unsignedInteger('from_price')->default(0);
            $table->unsignedInteger('adult_price')->nullable();
            $table->unsignedInteger('child_price')->nullable();
            $table->string('currency', 3)->default('EUR');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_featured')->default(false);
            $table->decimal('avg_rating', 3, 2)->default(0);
            $table->unsignedInteger('reviews_count')->default(0);
            $table->boolean('from_bokun')->default(false);
            $table->unsignedBigInteger('bokun_id')->nullable();
            $table->unsignedBigInteger('experience_id')->nullable();
            $table->string('bokun_booking_type', 30)->nullable();
            $table->string('bokun_capacity_type', 30)->nullable();
            $table->json('bokun_pricing_categories')->nullable();
            $table->timestamp('bokun_last_synced_at')->nullable();
            $table->timestamp('suspended_at')->nullable();
            $table->foreignId('suspended_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('suspension_reason')->nullable();
            $table->timestamps();

            $table->index('is_active');
            $table->index('from_price');
            $table->index('from_bokun');
            $table->index('bokun_id');
            $table->unique('bokun_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tours');
    }
};
