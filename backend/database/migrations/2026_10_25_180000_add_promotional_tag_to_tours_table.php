<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tours', function (Blueprint $table) {
            $table->string('promo_ribbon_text', 120)->nullable()->after('is_featured');
            $table->string('promo_ribbon_color', 7)->nullable()->after('promo_ribbon_text');
        });
    }

    public function down(): void
    {
        Schema::table('tours', function (Blueprint $table) {
            $table->dropColumn(['promo_ribbon_text', 'promo_ribbon_color']);
        });
    }
};
