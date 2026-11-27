<?php

namespace Tests\Feature\Admin;

use App\Models\FinanceAccount;
use App\Models\FinanceExpense;
use App\Models\SalesCreditNote;
use App\Models\SalesPayment;
use App\Models\SalesTransaction;
use App\Models\TaxConfig;
use App\Models\TaxTransaction;
use App\Models\User;
use Database\Seeders\FinanceAccountSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class FinanceTest extends TestCase
{
    use DatabaseTransactions;

    private const REPORT_DATE = '2099-01-10';

    public function test_only_admin_finance_and_viewer_can_access_finance_dashboard(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.finance.dashboard'))
            ->assertOk();

        $this->actingAs(User::factory()->finance()->create())
            ->get(route('admin.finance.dashboard'))
            ->assertOk();

        $this->actingAs(User::factory()->viewer()->create())
            ->get(route('admin.finance.dashboard'))
            ->assertOk();

        $this->actingAs(User::factory()->sales()->create())
            ->get(route('admin.finance.dashboard'))
            ->assertForbidden();

        $this->actingAs(User::factory()->create())
            ->get(route('admin.finance.dashboard'))
            ->assertForbidden();
    }

    public function test_viewer_cannot_open_customer_payment_cost_or_tax_detail_pages(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin)
            ->get(route('admin.finance.cogs'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Admin/Finance/Cogs'));
        $this->get(route('admin.finance.tax.section', ['section' => 'vat']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('section', 'vat'));
        $this->get(route('admin.sales.payments'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Admin/Sales/Payments'));

        $viewer = User::factory()->viewer()->create();
        $this->actingAs($viewer)
            ->get(route('admin.finance.dashboard'))->assertOk();
        $this->get(route('admin.finance.expenses'))->assertForbidden();
        $this->get(route('admin.finance.cogs'))->assertForbidden();
        $this->get(route('admin.finance.tax.section', ['section' => 'vat']))->assertForbidden();
        $this->get(route('admin.sales.payments'))->assertForbidden();

        $sales = User::factory()->sales()->create();
        $this->actingAs($sales)
            ->get(route('admin.finance.expenses'))->assertForbidden();
        $this->get(route('admin.finance.tax'))->assertForbidden();
    }

    public function test_report_aggregates_do_not_multiply_sales_by_items_payments_or_tax_rows(): void
    {
        $actor = User::factory()->admin()->create();
        $manual = $this->sale($actor, 'manual', 20000000, [7500000, 7500000]);
        $this->sale($actor, 'ekatalog', 4000000, [2000000]);
        $manual->creditNotes()->create([
            'idempotency_key' => (string) Str::uuid(),
            'type' => 'correction',
            'credit_date' => self::REPORT_DATE,
            'amount' => 2000000,
            'reason' => 'Koreksi harga berdasar dokumen',
            'created_by' => $actor->id,
        ]);
        foreach ([2000000, 3000000] as $amount) {
            $manual->payments()->create([
                'idempotency_key' => (string) Str::uuid(),
                'payment_date' => self::REPORT_DATE,
                'amount' => $amount,
                'method' => 'transfer',
                'is_verified' => true,
                'verified_by' => $actor->id,
                'verified_at' => now(),
                'recorded_by' => $actor->id,
            ]);
        }
        $account = $this->account();
        FinanceExpense::query()->create([
            'idempotency_key' => (string) Str::uuid(),
            'transaction_date' => self::REPORT_DATE,
            'vendor_name' => 'Vendor Fiktif',
            'account_id' => $account->id,
            'expense_type' => 'operating',
            'amount' => 2000000,
            'payment_method' => 'transfer',
            'status' => 'verified',
            'created_by' => $actor->id,
            'verified_by' => $actor->id,
            'verified_at' => now(),
        ]);
        $this->taxRow($actor, 'vat_output', 'pending', 110.5);
        $this->taxRow($actor, 'withholding_income_tax', 'verified', 33.25);
        TaxConfig::query()->create([
            'is_pkp' => true,
            'pph_regime' => 'corporate_income_tax',
            'entity_name' => 'CV Fiktif',
            'effective_from' => self::REPORT_DATE,
            'status' => 'verified',
            'set_by' => $actor->id,
            'verified_by' => $actor->id,
            'verified_at' => now(),
        ]);

        $this->actingAs($actor)->get(route('admin.finance.dashboard', [
            'from' => self::REPORT_DATE,
            'to' => self::REPORT_DATE,
        ]))->assertOk()->assertInertia(fn ($page) => $page
            ->where('report.gross_sales', 24000000)
            ->where('report.returns_and_discounts', 2000000)
            ->where('report.net_sales', 22000000)
            ->where('report.cogs', 17000000)
            ->where('report.gross_profit', 5000000)
            ->where('report.operating_expenses', 2000000)
            ->where('report.operating_profit', 3000000)
            ->where('report.verified_incoming_payments', 5000000)
            ->where('report.outgoing_cash', 2000000)
            ->where('report.receivable', 17000000)
            ->where('report.estimated_tax', 111)
            ->where('report.verified_tax', 33)
            ->where('report.pending_tax_unreconciled', 144)
            ->where('report.tax_config.is_pkp', true)
            ->where('report.tax_config.pph_regime', 'corporate_income_tax')
            ->where('report.temporary', true)
            ->where('report.sales_by_channel.0.gross_sales', 20000000)
            ->where('report.sales_by_channel.0.credits', 2000000)
            ->where('report.sales_by_channel.1.gross_sales', 4000000));

        $this->assertSame(2, $manual->items()->count());
        $this->assertSame(2, $manual->payments()->count());
        $this->assertSame(2, TaxTransaction::query()->count());
    }

    public function test_returns_are_reported_on_credit_date_and_hpp_gaps_mark_profit_temporary(): void
    {
        $actor = User::factory()->admin()->create();
        $previousMonth = '2098-12-10';
        $sale = $this->sale($actor, 'manual', 8000, [], ['order_date' => $previousMonth, 'cost_complete' => false]);
        $sale->creditNotes()->create([
            'idempotency_key' => (string) Str::uuid(),
            'type' => 'return',
            'credit_date' => self::REPORT_DATE,
            'amount' => 5000,
            'reason' => 'Retur barang berdasarkan bukti',
            'created_by' => $actor->id,
        ]);

        $report = app(\App\Services\FinanceReportService::class)->dashboard([
            'from' => self::REPORT_DATE,
            'to' => self::REPORT_DATE,
        ]);

        $this->assertSame(0, $report['gross_sales']);
        $this->assertSame(5000, $report['returns_and_discounts']);
        $this->assertSame(-5000, $report['net_sales']);
        $this->assertSame(-5000, $report['sales_by_period'][0]['net_sales']);
        $this->assertTrue($report['temporary']);
        $this->assertStringContainsString('retur belum dipetakan', implode(' ', $report['temporary_reasons']));
    }

    public function test_missing_cogs_is_explicitly_marked_in_the_report(): void
    {
        $actor = User::factory()->admin()->create();
        $this->sale($actor, 'manual', 8000, [], ['cost_complete' => false]);

        $report = app(\App\Services\FinanceReportService::class)->dashboard([
            'from' => self::REPORT_DATE,
            'to' => self::REPORT_DATE,
        ]);

        $this->assertSame(8000, $report['gross_sales']);
        $this->assertSame(0, $report['cogs']);
        $this->assertTrue($report['temporary']);
        $this->assertContains('1 transaksi memiliki HPP belum lengkap.', $report['temporary_reasons']);
    }

    public function test_tax_configuration_uses_effective_verified_non_pkp_record_without_automatic_vat(): void
    {
        $actor = User::factory()->finance()->create();
        TaxConfig::query()->create([
            'is_pkp' => true,
            'pph_regime' => 'pph_final_verified',
            'entity_name' => 'Konfigurasi Kedaluwarsa',
            'effective_from' => '2098-01-01',
            'effective_to' => '2098-12-31',
            'status' => 'verified',
            'set_by' => $actor->id,
            'verified_by' => $actor->id,
            'verified_at' => now(),
        ]);
        TaxConfig::query()->create([
            'is_pkp' => false,
            'pph_regime' => 'not_verified',
            'entity_name' => 'CV Fiktif Non-PKP',
            'effective_from' => self::REPORT_DATE,
            'status' => 'verified',
            'set_by' => $actor->id,
            'verified_by' => $actor->id,
            'verified_at' => now(),
        ]);
        $report = app(\App\Services\FinanceReportService::class)->dashboard([
            'from' => self::REPORT_DATE,
            'to' => self::REPORT_DATE,
        ]);

        $this->assertFalse($report['tax_config']['is_pkp']);
        $this->assertSame('not_verified', $report['tax_config']['pph_regime']);
        $this->assertSame(0, $report['estimated_tax']);
        $this->assertSame(0, $report['gross_sales']);
    }

    public function test_tax_submenus_filter_vat_pph_withholding_and_reconciliation_without_public_data(): void
    {
        $actor = User::factory()->finance()->create();
        $this->taxRow($actor, 'vat_output', 'pending', 1100, ['tax_role' => 'output']);
        $this->taxRow($actor, 'withholding_income_tax', 'verified', 250, [
            'tax_role' => 'withheld_by_other_party',
            'channel' => 'ekatalog',
            'withholding_status' => 'dipungut_instansi',
            'proof_number' => 'BUKTI-FIKTIF-01',
        ]);
        $this->taxRow($actor, 'self_assessment_income_tax', 'reconciled', 75, ['tax_role' => 'paid_self']);

        $this->actingAs($actor)
            ->get(route('admin.finance.tax.section', ['section' => 'vat']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('transactions.total', 1)->where('section', 'vat'));
        $this->get(route('admin.finance.tax.section', ['section' => 'pph']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('transactions.total', 2));
        $this->get(route('admin.finance.tax.section', ['section' => 'withholding']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('transactions.total', 1)
                ->where('transactions.data.0.withholding_status', 'dipungut_instansi')
                ->where('transactions.data.0.proof_number', 'BUKTI-FIKTIF-01'));
        $this->get(route('admin.finance.tax.section', ['section' => 'reconciliation']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('transactions.total', 3));
        $this->get('/katalog?q=CV+Fiktif+Non-PKP')->assertOk()->assertDontSee('tax_configs');
    }

    public function test_finance_expense_requires_management_role_and_has_temporary_status(): void
    {
        $account = FinanceAccount::query()->first();
        if (! $account) {
            $this->seed(FinanceAccountSeeder::class);
            $account = FinanceAccount::query()->firstOrFail();
        }

        $this->actingAs(User::factory()->viewer()->create())
            ->post(route('admin.finance.expenses.store'), [
                'idempotency_key' => (string) Str::uuid(),
                'transaction_date' => today()->toDateString(),
                'vendor_name' => 'Vendor Uji',
                'account_id' => $account->id,
                'expense_type' => 'operating',
                'amount' => 2000000,
                'payment_method' => 'transfer',
            ])->assertForbidden();

        $finance = User::factory()->finance()->create();
        $this->actingAs($finance)
            ->post(route('admin.finance.expenses.store'), [
                'idempotency_key' => (string) Str::uuid(),
                'transaction_date' => today()->toDateString(),
                'vendor_name' => 'Vendor Uji',
                'document_number' => 'INV-UJI',
                'account_id' => $account->id,
                'expense_type' => 'operating',
                'description' => 'Biaya operasional uji',
                'amount' => 2000000,
                'payment_method' => 'transfer',
                'payment_reference' => 'TRX-UJI',
            ])->assertSessionHasNoErrors();

        $expense = FinanceExpense::query()->latest('id')->firstOrFail();
        $this->assertSame('draft', $expense->status);

        $this->post(route('admin.finance.expenses.verify', $expense))
            ->assertSessionHasNoErrors();
        $expense->refresh();
        $this->assertSame('verified', $expense->status);
        $this->assertDatabaseHas('finance_audit_events', [
            'subject_type' => 'FinanceExpense',
            'subject_id' => $expense->id,
            'actor_id' => $finance->id,
            'action' => 'expense_verified',
        ]);
    }

    public function test_tax_data_is_manual_pending_and_not_auto_final(): void
    {
        $finance = User::factory()->finance()->create();
        $this->actingAs($finance);

        $this->post(route('admin.finance.tax.config'), [
            'is_pkp' => false,
            'pph_regime' => 'not_verified',
            'entity_name' => 'CV Uji',
            'npwp' => null,
            'effective_from' => today()->toDateString(),
            'source_reference' => 'Belum ada bukti konsultasi',
        ])->assertSessionHasNoErrors();

        $config = TaxConfig::query()->latest('id')->firstOrFail();
        $this->assertSame('draft', $config->status);
        $this->assertFalse($config->is_pkp);

        $this->post(route('admin.finance.tax.transaction'), [
            'idempotency_key' => (string) Str::uuid(),
            'tax_date' => today()->toDateString(),
            'tax_type' => 'vat_output',
            'tax_role' => 'output',
            'channel' => 'manual',
            'dpp' => 10000000,
            'rate' => 11,
            'amount' => 1100000,
            'document_number' => 'FAKTUR-UJI',
            'proof_number' => null,
            'counterparty' => 'Pelanggan Uji',
            'withholding_status' => 'belum_ada_bukti',
        ])->assertSessionHasNoErrors();

        $tax = TaxTransaction::query()->latest('id')->firstOrFail();
        $this->assertSame('pending', $tax->status);
        $this->assertSame('11.000000', (string) $tax->rate);

        $this->get(route('admin.finance.dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Finance/Dashboard')
                ->where('report.temporary', true)
                ->where('report.estimated_tax', 1100000));
    }

    public function test_csv_export_is_available_to_authorized_finance_roles(): void
    {
        foreach ([User::factory()->admin()->create(), User::factory()->finance()->create(), User::factory()->viewer()->create()] as $user) {
            $this->actingAs($user)
                ->get(route('admin.finance.export', ['format' => 'csv']))
                ->assertOk()
                ->assertHeader('content-type', 'text/csv; charset=UTF-8');
        }

        $this->actingAs(User::factory()->sales()->create())
            ->get(route('admin.finance.export', ['format' => 'csv']))
            ->assertForbidden();
    }

    private function account(): FinanceAccount
    {
        $account = FinanceAccount::query()->first();
        if (! $account) {
            $this->seed(FinanceAccountSeeder::class);
            $account = FinanceAccount::query()->firstOrFail();
        }

        return $account;
    }

    /**
     * @param  array<int, int>  $itemCosts
     * @param  array<string, mixed>  $overrides
     */
    private function sale(User $actor, string $channel, int $amount, array $itemCosts, array $overrides = []): SalesTransaction
    {
        $attributes = array_replace([
            'order_date' => self::REPORT_DATE,
            'channel' => $channel,
            'customer_name' => 'Pelanggan Fiktif',
            'customer_type' => 'company',
            'entered_by' => $actor->id,
            'currency' => 'IDR',
            'status' => 'partially_paid',
            'subtotal' => $amount,
            'grand_total' => $amount,
            'cost_total' => array_sum($itemCosts),
            'cost_complete' => count($itemCosts) > 0,
        ], $overrides);
        $transaction = SalesTransaction::query()->create($attributes);
        $transaction->transaction_number = 'TST-'.Str::upper(Str::random(10));
        $transaction->save();

        if ($itemCosts) {
            $itemAmount = (int) ($amount / count($itemCosts));
            foreach ($itemCosts as $index => $cost) {
                $transaction->items()->create([
                    'sku' => 'SKU-'.$index,
                    'product_name' => 'Produk Fiktif '.$index,
                    'quantity' => 1,
                    'unit' => 'unit',
                    'unit_price' => $itemAmount,
                    'line_subtotal' => $itemAmount,
                    'line_discount' => 0,
                    'transaction_discount_allocated' => 0,
                    'extra_charge_allocated' => 0,
                    'taxable_base' => $itemAmount,
                    'tax_allocated' => 0,
                    'line_total' => $itemAmount,
                    'cost_unit_price' => $cost,
                ]);
            }
        }

        return $transaction;
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function taxRow(User $actor, string $taxType, string $status, float $amount, array $overrides = []): TaxTransaction
    {
        return TaxTransaction::query()->create(array_replace([
            'idempotency_key' => (string) Str::uuid(),
            'tax_date' => self::REPORT_DATE,
            'tax_type' => $taxType,
            'tax_role' => 'output',
            'channel' => 'manual',
            'dpp' => $amount * 10,
            'rate' => 11,
            'amount' => $amount,
            'status' => $status,
            'created_by' => $actor->id,
            'verified_by' => $status === 'pending' ? null : $actor->id,
            'verified_at' => $status === 'pending' ? null : now(),
        ], $overrides));
    }
}
