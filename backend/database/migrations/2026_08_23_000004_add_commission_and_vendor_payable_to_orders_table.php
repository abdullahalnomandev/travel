<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->decimal('commission_percent', 5, 2)->nullable()->after('total_amount');
            $table->unsignedInteger('commission_amount')->nullable()->after('commission_percent');
            $table->unsignedInteger('vendor_payable')->nullable()->after('commission_amount');
        });

        DB::table('orders')->whereIn('status', ['paid', 'active', 'completed'])->update([
            'commission_percent' => null,
            'commission_amount' => 0,
            'vendor_payable' => 0,
        ]);
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['commission_percent', 'commission_amount', 'vendor_payable']);
        });
    }
};
