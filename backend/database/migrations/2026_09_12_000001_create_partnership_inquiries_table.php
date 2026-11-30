<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Travel agent / affiliate partnership inquiries submitted from the public
 * site. Kept apart from support_messages: these route straight to a fixed
 * partnerships mailbox rather than the admin-configurable support recipient,
 * and are a different audience (prospective affiliates, not customers).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partnership_inquiries', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('operation_country');
            $table->string('portfolio_link')->nullable();
            $table->string('phone');
            $table->string('email');
            $table->string('message', 300);
            $table->string('status')->default('open');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('partnership_inquiries');
    }
};
