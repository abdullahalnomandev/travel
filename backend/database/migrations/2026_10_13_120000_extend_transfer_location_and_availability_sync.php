<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('bokun_tour_locations', 'place_type')) {
            Schema::table('bokun_tour_locations', function (Blueprint $table) {
                $table->string('place_type', 16)->default('pickup')->after('bokun_id');
                $table->string('title')->nullable()->after('location');
                $table->string('address', 512)->nullable()->after('title');
                $table->boolean('is_active')->default(true)->after('address');
                $table->timestamp('synced_at')->nullable()->after('is_active');

                $table->index(['place_type', 'location'], 'btl_place_type_location_idx');
                $table->index(['tour_id', 'place_type'], 'btl_tour_place_type_idx');
            });
        }

        if (Schema::hasColumn('bokun_tour_locations', 'place_type')) {
            if ($this->indexExists('bokun_tour_locations', 'bokun_tour_locations_tour_id_location_unique')) {
                Schema::table('bokun_tour_locations', function (Blueprint $table) {
                    $table->dropUnique(['tour_id', 'location']);
                });
            }

            if (! $this->indexExists('bokun_tour_locations', 'btl_tour_type_place_unique')) {
                Schema::table('bokun_tour_locations', function (Blueprint $table) {
                    $table->unique(
                        ['tour_id', 'place_type', 'bokun_pickup_place_id', 'location'],
                        'btl_tour_type_place_unique',
                    );
                });
            }
        }

        if (! Schema::hasTable('bokun_transfer_availability_slots')) {
            Schema::create('bokun_transfer_availability_slots', function (Blueprint $table) {
                $table->id();
                $table->foreignId('tour_id')->constrained()->cascadeOnDelete();
                $table->unsignedBigInteger('bokun_id');
                $table->date('travel_date');
                $table->unsignedBigInteger('bokun_rate_id')->nullable();
                $table->unsignedBigInteger('start_time_id')->nullable();
                $table->string('start_time', 32)->nullable();
                $table->char('currency', 3)->default('USD');
                $table->unsignedInteger('price_cents')->default(0);
                $table->unsignedInteger('child_price_cents')->nullable();
                $table->unsignedSmallInteger('availability_count')->nullable();
                $table->boolean('unlimited')->default(false);
                $table->boolean('sold_out')->default(false);
                $table->boolean('is_active')->default(true);
                $table->timestamp('synced_at')->nullable();
                $table->timestamps();

                $table->unique(
                    ['tour_id', 'travel_date', 'start_time_id', 'bokun_rate_id'],
                    'bokun_xfer_slots_unique',
                );
                $table->index(['tour_id', 'travel_date', 'is_active'], 'bokun_xfer_slots_tour_date_idx');
                $table->index(['travel_date', 'is_active'], 'bokun_xfer_slots_date_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('bokun_transfer_availability_slots');

        if (Schema::hasColumn('bokun_tour_locations', 'place_type')) {
            Schema::table('bokun_tour_locations', function (Blueprint $table) {
                try {
                    $table->dropUnique('btl_tour_type_place_unique');
                } catch (\Throwable) {
                }
                try {
                    $table->dropIndex('btl_place_type_location_idx');
                    $table->dropIndex('btl_tour_place_type_idx');
                } catch (\Throwable) {
                }
                $table->dropColumn([
                    'place_type',
                    'title',
                    'address',
                    'is_active',
                    'synced_at',
                ]);
                $table->unique(['tour_id', 'location']);
            });
        }
    }

    private function indexExists(string $table, string $index): bool
    {
        $connection = Schema::getConnection();
        $driver = $connection->getDriverName();

        if ($driver === 'sqlite') {
            $rows = $connection->select("PRAGMA index_list('{$table}')");

            return collect($rows)->contains(fn ($row) => ($row->name ?? '') === $index);
        }

        $database = $connection->getDatabaseName();
        $rows = $connection->select(
            'SELECT COUNT(*) AS c FROM information_schema.statistics WHERE table_schema = ? AND table_name = ? AND index_name = ?',
            [$database, $table, $index],
        );

        return (int) ($rows[0]->c ?? 0) > 0;
    }
};
