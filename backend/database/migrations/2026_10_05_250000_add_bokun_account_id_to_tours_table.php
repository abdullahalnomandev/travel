<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tours', function (Blueprint $table) {
            $table->foreignId('bokun_account_id')
                ->nullable()
                ->after('bokun_id')
                ->constrained('bokun_accounts')
                ->nullOnDelete();

            $table->index('bokun_account_id');
        });
    }

    public function down(): void
    {
        Schema::table('tours', function (Blueprint $table) {
            $table->dropForeign(['bokun_account_id']);
            $table->dropIndex(['bokun_account_id']);
            $table->dropColumn('bokun_account_id');
        });
    }
};
