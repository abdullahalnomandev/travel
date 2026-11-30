<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Vendor cancellation penalties (see OrderCancellationService) can push a
 * vendor wallet's balance below zero — a real debt offset by future
 * earnings. The affected columns move from unsigned to signed so that
 * remains a normal write instead of a database error.
 *
 * hold_amount/total_earned/total_withdraw/total_fees are untouched: they
 * never go negative in this flow.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('wallets', function (Blueprint $table) {
            $table->bigInteger('balance')->default(0)->change();
            $table->bigInteger('pending_amount')->default(0)->change();
        });

        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->bigInteger('balance_after')->change();
        });
    }

    public function down(): void
    {
        Schema::table('wallets', function (Blueprint $table) {
            $table->unsignedBigInteger('balance')->default(0)->change();
            $table->unsignedBigInteger('pending_amount')->default(0)->change();
        });

        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->unsignedBigInteger('balance_after')->change();
        });
    }
};
