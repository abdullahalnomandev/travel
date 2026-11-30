<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tour_images', function (Blueprint $table) {
            $table->string('media_type', 20)->default('image')->after('tour_id');
            $table->string('youtube_url', 500)->nullable()->after('image');
        });
    }

    public function down(): void
    {
        Schema::table('tour_images', function (Blueprint $table) {
            $table->dropColumn(['media_type', 'youtube_url']);
        });
    }
};
