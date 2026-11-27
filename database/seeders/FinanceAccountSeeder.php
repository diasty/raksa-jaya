<?php

namespace Database\Seeders;

use App\Models\FinanceAccount;
use Illuminate\Database\Seeder;

class FinanceAccountSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            ['code' => '1001', 'name' => 'Kas', 'type' => 'cash'],
            ['code' => '1002', 'name' => 'Bank', 'type' => 'bank'],
            ['code' => '1101', 'name' => 'Piutang usaha', 'type' => 'receivable'],
            ['code' => '4001', 'name' => 'Penjualan', 'type' => 'sales'],
            ['code' => '4002', 'name' => 'Retur dan diskon penjualan', 'type' => 'sales_adjustment'],
            ['code' => '5001', 'name' => 'Harga pokok penjualan', 'type' => 'cogs'],
            ['code' => '6001', 'name' => 'Gaji', 'type' => 'operating'],
            ['code' => '6002', 'name' => 'Transportasi', 'type' => 'operating'],
            ['code' => '6003', 'name' => 'Listrik', 'type' => 'operating'],
            ['code' => '6004', 'name' => 'Internet', 'type' => 'operating'],
            ['code' => '6005', 'name' => 'Sewa', 'type' => 'operating'],
            ['code' => '6006', 'name' => 'Perlengkapan', 'type' => 'operating'],
            ['code' => '6007', 'name' => 'Admin bank', 'type' => 'operating'],
            ['code' => '7001', 'name' => 'Pembelian persediaan', 'type' => 'inventory'],
            ['code' => '7002', 'name' => 'Pembelian aset', 'type' => 'asset'],
            ['code' => '8001', 'name' => 'Biaya lain', 'type' => 'other_expense'],
        ];

        foreach ($accounts as $account) {
            FinanceAccount::query()->updateOrCreate(
                ['code' => $account['code']],
                $account + ['is_active' => true],
            );
        }
    }
}
