<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The original unique constraint name on vendor_wallets.user_id.
     * Verified empirically via `SHOW INDEX FROM vendor_wallets` — MySQL's
     * RENAME TABLE does not rename existing index/constraint names, so this
     * name survives the table rename below and must be used as-is when
     * dropping it.
     */
    private const ORIGINAL_USER_ID_UNIQUE = 'vendor_wallets_user_id_unique';

    public function up(): void
    {
        Schema::rename('vendor_wallets', 'wallets');

        Schema::table('wallets', function (Blueprint $table) {
            $table->renameColumn('available_balance', 'balance');
            $table->renameColumn('pending_balance', 'pending_amount');
            $table->renameColumn('total_withdrawn', 'total_withdraw');
        });

        Schema::table('wallets', function (Blueprint $table) {
            $table->string('type')->default('vendor')->after('user_id');
            $table->unsignedBigInteger('hold_amount')->default(0)->after('pending_amount');
        });

        // MySQL uses the existing user_id unique index to satisfy the
        // user_id foreign key, so the new composite unique must be added
        // before the old single-column unique can be dropped — otherwise
        // MySQL refuses to drop it ("needed in a foreign key constraint").
        Schema::table('wallets', function (Blueprint $table) {
            $table->unique(['user_id', 'type']);
        });

        Schema::table('wallets', function (Blueprint $table) {
            $table->dropUnique(self::ORIGINAL_USER_ID_UNIQUE);
        });

        Schema::rename('vendor_wallet_transactions', 'wallet_transactions');

        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->renameColumn('vendor_wallet_id', 'wallet_id');
        });

        Schema::rename('vendor_withdrawals', 'withdrawals');

        Schema::table('withdrawals', function (Blueprint $table) {
            $table->renameColumn('vendor_wallet_id', 'wallet_id');
        });
    }

    public function down(): void
    {
        Schema::table('withdrawals', function (Blueprint $table) {
            $table->renameColumn('wallet_id', 'vendor_wallet_id');
        });

        Schema::rename('withdrawals', 'vendor_withdrawals');

        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->renameColumn('wallet_id', 'vendor_wallet_id');
        });

        Schema::rename('wallet_transactions', 'vendor_wallet_transactions');

        // Same FK-dependency ordering constraint as in up(): add the
        // single-column unique back before dropping the composite one.
        Schema::table('wallets', function (Blueprint $table) {
            $table->unique('user_id', self::ORIGINAL_USER_ID_UNIQUE);
        });

        Schema::table('wallets', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'type']);
        });

        Schema::table('wallets', function (Blueprint $table) {
            $table->dropColumn(['type', 'hold_amount']);
        });

        Schema::table('wallets', function (Blueprint $table) {
            $table->renameColumn('balance', 'available_balance');
            $table->renameColumn('pending_amount', 'pending_balance');
            $table->renameColumn('total_withdraw', 'total_withdrawn');
        });

        Schema::rename('wallets', 'vendor_wallets');
    }
};
