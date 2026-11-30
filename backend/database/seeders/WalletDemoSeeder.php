<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use Illuminate\Database\Seeder;

class WalletDemoSeeder extends Seeder
{
    /** Test balance shown in vendor wallet UI (USD). Stored in DB as cents. */
    public const TEST_BALANCE_USD = 50000;

    public function run(): void
    {
        $vendor = User::query()->where('email', 'vendor@gmail.com')->first();

        if (! $vendor) {
            $this->command?->warn('Demo vendor (vendor@gmail.com) not found. Skipping wallet seed.');

            return;
        }

        $amountCents = self::TEST_BALANCE_USD * 100;

        $wallet = Wallet::query()->firstOrCreate(
            ['user_id' => $vendor->id, 'type' => 'vendor'],
            ['currency' => 'USD'],
        );

        $wallet->update([
            'balance' => $amountCents,
            'pending_amount' => 0,
            'total_earned' => $amountCents,
            'total_withdraw' => 0,
            'total_fees' => 0,
            'payout_method' => 'bank_transfer',
            'bank_name' => 'Demo Bank',
            'account_holder' => $vendor->name ?? 'Demo Vendor',
            'account_number' => '1234567890',
            'routing_number' => '021000021',
        ]);

        WalletTransaction::query()->updateOrCreate(
            [
                'wallet_id' => $wallet->id,
                'reference_type' => 'demo_seed',
                'reference_id' => $vendor->id,
                'category' => WalletTransaction::CATEGORY_ADJUSTMENT,
            ],
            [
                'type' => WalletTransaction::TYPE_CREDIT,
                'amount' => $amountCents,
                'balance_after' => $amountCents,
                'currency' => $wallet->currency,
                'description' => 'Demo test balance for vendor wallet',
                'metadata' => ['source' => 'WalletDemoSeeder'],
            ],
        );

        $this->command?->info(sprintf(
            'Vendor wallet credited: $%s for %s',
            number_format(self::TEST_BALANCE_USD, 2),
            $vendor->email,
        ));
    }
}
