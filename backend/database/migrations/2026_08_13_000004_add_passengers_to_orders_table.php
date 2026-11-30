<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('orders', 'passengers')) {
            return;
        }

        Schema::table('orders', function (Blueprint $table) {
            $table->json('passengers')->nullable()->after('children');
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('orders', 'passengers')) {
            return;
        }

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('passengers');
        });
    }
};
