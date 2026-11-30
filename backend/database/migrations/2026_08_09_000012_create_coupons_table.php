<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vendor_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->string('code')->unique();
            $table->string('type'); // percentage | fixed
            $table->unsignedInteger('value');
            $table->unsignedInteger('min_purchase')->default(0);
            $table->unsignedInteger('usage_limit')->nullable();
            $table->unsignedInteger('used_count')->default(0);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->boolean('is_disabled')->default(false);
            $table->timestamps();

            $table->index('vendor_id');
            $table->index(['vendor_id', 'is_disabled']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupons');
    }
};
