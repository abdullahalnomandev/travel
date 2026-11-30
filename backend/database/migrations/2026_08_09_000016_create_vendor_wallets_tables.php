<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendor_wallets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('available_balance')->default(0);
            $table->unsignedBigInteger('pending_balance')->default(0);
            $table->unsignedBigInteger('total_earned')->default(0);
            $table->unsignedBigInteger('total_withdrawn')->default(0);
            $table->unsignedBigInteger('total_fees')->default(0);
            $table->string('currency', 3)->default('USD');
            $table->string('payout_method')->nullable();
            $table->string('bank_name')->nullable();
            $table->string('account_holder')->nullable();
            $table->string('account_number')->nullable();
            $table->string('routing_number')->nullable();
            $table->string('swift_code')->nullable();
            $table->timestamps();
        });

        Schema::create('vendor_wallet_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vendor_wallet_id')->constrained()->cascadeOnDelete();
            $table->string('type');
            $table->string('category');
            $table->bigInteger('amount');
            $table->unsignedBigInteger('balance_after');
            $table->string('currency', 3)->default('USD');
            $table->string('description');
            $table->string('reference_type')->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['vendor_wallet_id', 'created_at']);
            $table->unique(['reference_type', 'reference_id', 'category'], 'vendor_wallet_tx_ref_unique');
        });

        Schema::create('vendor_withdrawals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vendor_wallet_id')->constrained()->cascadeOnDelete();
            $table->string('withdrawal_number')->unique();
            $table->unsignedBigInteger('amount');
            $table->unsignedBigInteger('fee')->default(0);
            $table->unsignedBigInteger('net_amount');
            $table->string('currency', 3)->default('USD');
            $table->string('status')->default('pending');
            $table->string('payout_method')->nullable();
            $table->json('payout_details')->nullable();
            $table->text('vendor_note')->nullable();
            $table->text('admin_note')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->index(['vendor_wallet_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vendor_withdrawals');
        Schema::dropIfExists('vendor_wallet_transactions');
        Schema::dropIfExists('vendor_wallets');
    }
};
