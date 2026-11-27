<?php

namespace Tests\Feature\Admin;

use App\Models\FinanceAccount;
use App\Models\FinanceExpense;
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
}
