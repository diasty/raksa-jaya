<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Product;
use App\Models\SalesTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class SalesTransactionTest extends TestCase
{
    use DatabaseTransactions;

    public function test_sales_management_is_available_to_admins_only(): void
    {
        $this->get(route('admin.sales.index'))->assertRedirect(route('admin.login'));

        $this->actingAs(User::factory()->create())
            ->get(route('admin.sales.index'))
            ->assertForbidden();

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.sales.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Admin/Sales/Index'));
    }

    public function test_server_calculates_totals_and_preserves_catalog_snapshots(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::factory()->create();
        $product = Product::factory()->create([
            'category_id' => $category->id,
            'name' => 'Snapshot Laptop',
            'brand' => 'Snapshot Brand',
            'model' => 'Model One',
            'price' => 999999,
        ]);
        $this->actingAs($admin);

        $this->post(route('admin.sales.store'), $this->draftPayload([
            'items' => [[
                'product_id' => $product->id,
                'sku' => 'SKU-1',
                'quantity' => '2',
                'unit' => 'unit',
                'unit_price' => 1000,
                'line_discount' => 100,
                'cost_unit_price' => 500,
            ]],
            'transaction_discount' => 50,
            'extra_charges' => 50,
            'tax_components' => [['name' => 'Pajak manual', 'rate_percent' => '0', 'amount' => 15]],
            'grand_total' => 1,
        ]))->assertSessionHasNoErrors();

        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->assertSame('RJP-'.now()->format('Ym').'-'.str_pad((string) $transaction->id, 6, '0', STR_PAD_LEFT), $transaction->transaction_number);
        $this->assertSame(1915, $transaction->grand_total);
        $this->assertSame(1900, $transaction->items()->firstOrFail()->taxable_base);
        $this->assertSame(1000, $transaction->items()->firstOrFail()->unit_price);
        $this->assertTrue($transaction->cost_complete);

        $product->update(['name' => 'Renamed Product', 'price' => 2000000]);
        $this->assertSame('Snapshot Laptop', $transaction->items()->firstOrFail()->product_name);
        $this->assertSame(1000, $transaction->items()->firstOrFail()->unit_price);
    }

    public function test_confirmed_transactions_accept_partial_payments_and_reject_overpayment(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $this->post(route('admin.sales.store'), $this->draftPayload())->assertSessionHasNoErrors();
        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->post(route('admin.sales.confirm', $transaction))->assertSessionHasNoErrors();

        $key = (string) Str::uuid();
        $reference = 'REF-'.Str::random(8);
        $this->post(route('admin.sales.payments.store', $transaction), [
            'idempotency_key' => $key,
            'payment_date' => today()->toDateString(),
            'amount' => 600,
            'method' => 'transfer',
            'reference_number' => $reference,
            'cash_account' => 'Bank Operasional',
            'is_verified' => true,
        ])->assertSessionHasNoErrors();
        $transaction->refresh();
        $this->assertSame('partially_paid', $transaction->status);
        $this->assertSame(400, $transaction->balanceDue());

        $this->post(route('admin.sales.payments.store', $transaction), [
            'idempotency_key' => (string) Str::uuid(),
            'payment_date' => today()->toDateString(),
            'amount' => 401,
            'method' => 'cash',
            'is_verified' => true,
        ])->assertSessionHasErrors('amount');
        $this->assertSame(600, (int) $transaction->payments()->sum('amount'));
        $this->post(route('admin.sales.payments.store', $transaction), [
            'idempotency_key' => (string) Str::uuid(),
            'payment_date' => today()->toDateString(),
            'amount' => 400,
            'method' => 'cash',
            'is_verified' => true,
        ])->assertSessionHasNoErrors();
        $transaction->refresh();
        $this->assertSame('paid', $transaction->status);
        $this->assertSame(0, $transaction->balanceDue());
        $this->get(route('admin.sales.index', ['q' => $reference]))
            ->assertInertia(fn ($page) => $page->where('transactions.total', 1));
    }

    public function test_repeated_payment_request_with_the_same_idempotency_key_is_not_counted_twice(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $this->post(route('admin.sales.store'), $this->draftPayload())->assertSessionHasNoErrors();
        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->post(route('admin.sales.confirm', $transaction))->assertSessionHasNoErrors();

        $payload = [
            'idempotency_key' => (string) Str::uuid(),
            'payment_date' => today()->toDateString(),
            'amount' => 1000,
            'method' => 'transfer',
            'is_verified' => true,
        ];
        $this->post(route('admin.sales.payments.store', $transaction), $payload)->assertSessionHasNoErrors();
        $this->post(route('admin.sales.payments.store', $transaction), $payload)->assertSessionHasNoErrors();

        $this->assertSame(1, $transaction->payments()->count());
        $this->assertSame(1000, (int) $transaction->payments()->sum('amount'));
    }

    public function test_return_is_recorded_as_a_credit_note_without_deleting_the_sale(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $this->post(route('admin.sales.store'), $this->draftPayload())->assertSessionHasNoErrors();
        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->post(route('admin.sales.confirm', $transaction))->assertSessionHasNoErrors();
        $this->post(route('admin.sales.payments.store', $transaction), [
            'idempotency_key' => (string) Str::uuid(),
            'payment_date' => today()->toDateString(),
            'amount' => 1000,
            'method' => 'transfer',
            'is_verified' => true,
        ])->assertSessionHasNoErrors();
        $this->post(route('admin.sales.credits.store', $transaction), [
            'idempotency_key' => (string) Str::uuid(),
            'type' => 'return',
            'credit_date' => today()->toDateString(),
            'amount' => 1000,
            'reason' => 'Retur penuh dengan dokumen retur yang sah',
        ])->assertSessionHasNoErrors();

        $transaction->refresh();
        $this->assertSame('returned', $transaction->status);
        $this->assertSame(-1000, $transaction->balanceDue());
        $this->assertDatabaseHas('sales_credit_notes', ['sales_transaction_id' => $transaction->id, 'amount' => 1000]);
        $this->assertDatabaseHas('sales_audit_events', ['sales_transaction_id' => $transaction->id, 'action' => 'credit_note_issued']);
    }

    public function test_uploaded_transaction_documents_are_private_and_admin_downloads_are_scoped(): void
    {
        Storage::fake('sales-private');
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $this->post(route('admin.sales.store'), $this->draftPayload())->assertSessionHasNoErrors();
        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();

        $this->post(route('admin.sales.attachments.store', $transaction), [
            'category' => 'transfer_proof',
            'document' => UploadedFile::fake()->create('proof.pdf', 20, 'application/pdf'),
        ])->assertSessionHasNoErrors();

        $attachment = $transaction->attachments()->firstOrFail();
        Storage::disk('sales-private')->assertExists($attachment->path);
        $this->get(route('admin.sales.attachments.download', [$transaction, $attachment]))
            ->assertOk()
            ->assertHeader('content-disposition');
    }

    public function test_admin_can_print_a_transaction_and_export_filtered_reports(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $this->post(route('admin.sales.store'), $this->draftPayload())->assertSessionHasNoErrors();
        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->post(route('admin.sales.confirm', $transaction))->assertSessionHasNoErrors();

        $this->get(route('admin.sales.print', $transaction))
            ->assertOk()
            ->assertSee('INVOICE PENJUALAN')
            ->assertSee($transaction->transaction_number);

        $filters = ['from' => today()->toDateString(), 'to' => today()->toDateString()];
        $this->get(route('admin.sales.report', $filters))
            ->assertOk()
            ->assertSee('Jumlah baris')
            ->assertSee($transaction->transaction_number);

        $this->get(route('admin.sales.export', $filters + ['format' => 'csv']))
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');
        $this->get(route('admin.sales.export', $filters + ['format' => 'xlsx']))
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            ->assertHeader('content-disposition');
    }

    public function test_external_order_numbers_are_unique_per_channel(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $payload = $this->draftPayload([
            'channel' => 'ekatalog',
            'external_order_number' => 'E-KATALOG-ORDER-1',
            'external_reference_url' => 'https://example.test/order/1',
        ]);
        $this->post(route('admin.sales.store'), $payload)->assertSessionHasNoErrors();
        $this->post(route('admin.sales.store'), $payload)->assertSessionHasErrors('external_order_number');
    }

    public function test_ekatalog_order_uses_separate_external_reference_and_is_filterable(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $payload = $this->draftPayload([
            'channel' => 'ekatalog',
            'customer_name' => 'Instansi Fiktif',
            'customer_type' => 'institution',
            'external_order_number' => 'EXT-ORDER-FIKTIF-17',
            'external_reference_url' => 'https://example.test/ekatalog/order/17',
            'document_number' => 'DOC-INTERNAL-17',
        ]);
        $this->post(route('admin.sales.store'), $payload)->assertSessionHasNoErrors();

        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->assertSame('ekatalog', $transaction->channel);
        $this->assertNotSame($transaction->transaction_number, $transaction->external_order_number);
        $this->assertSame('EXT-ORDER-FIKTIF-17', $transaction->external_order_number);

        $this->get(route('admin.sales.index', ['channel' => 'ekatalog', 'q' => 'EXT-ORDER-FIKTIF-17']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('transactions.total', 1));
        $this->get(route('admin.sales.index', ['channel' => 'manual', 'q' => 'EXT-ORDER-FIKTIF-17']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('transactions.total', 0));
    }

    public function test_cancellation_requires_reason_and_keeps_audit_trail(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $this->post(route('admin.sales.store'), $this->draftPayload())->assertSessionHasNoErrors();
        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->post(route('admin.sales.confirm', $transaction))->assertSessionHasNoErrors();

        $this->post(route('admin.sales.cancel', $transaction), ['reason' => ''])->assertSessionHasErrors('reason');
        $this->post(route('admin.sales.cancel', $transaction), ['reason' => 'Pesanan dibatalkan oleh pelanggan'])
            ->assertSessionHasNoErrors();

        $transaction->refresh();
        $this->assertSame('cancelled', $transaction->status);
        $this->assertSame('Pesanan dibatalkan oleh pelanggan', $transaction->void_reason);
        $this->assertDatabaseHas('sales_audit_events', [
            'sales_transaction_id' => $transaction->id,
            'actor_id' => $admin->id,
            'action' => 'cancelled',
        ]);
    }

    public function test_sales_roles_are_separated_by_policy_and_middleware(): void
    {
        $salesUser = User::factory()->sales()->create();
        $this->actingAs($salesUser)
            ->get(route('admin.sales.index'))
            ->assertOk();
        $this->get(route('admin.sales.create'))->assertOk();
        $this->post(route('admin.sales.store'), $this->draftPayload())->assertSessionHasNoErrors();
        $transaction = SalesTransaction::query()->latest('id')->firstOrFail();
        $this->post(route('admin.sales.confirm', $transaction))->assertSessionHasNoErrors();
        $this->assertSame($salesUser->id, $transaction->fresh()->entered_by);

        $this->actingAs(User::factory()->sales()->create())
            ->get(route('admin.sales.show', $transaction))
            ->assertForbidden();

        $this->actingAs(User::factory()->finance()->create());
        $this->get(route('admin.sales.index'))->assertOk();
        $this->get(route('admin.sales.create'))->assertForbidden();
        $this->post(route('admin.sales.payments.store', $transaction), [
            'idempotency_key' => (string) Str::uuid(),
            'payment_date' => today()->toDateString(),
            'amount' => 1000,
            'method' => 'transfer',
            'is_verified' => true,
        ])->assertSessionHasNoErrors();

        $this->actingAs(User::factory()->viewer()->create());
        $this->get(route('admin.sales.index'))->assertForbidden();
        $this->get(route('admin.sales.create'))->assertForbidden();
        $this->get(route('admin.dashboard'))->assertForbidden();
        $this->get(route('admin.sales.export', ['format' => 'csv']))->assertForbidden();
        $this->get(route('admin.sales.report'))->assertForbidden();
        $this->get(route('admin.sales.payments'))->assertForbidden();

        $this->actingAs(User::factory()->create())
            ->get(route('admin.sales.index'))
            ->assertForbidden();
    }

    public function test_transaction_data_and_private_documents_are_not_publicly_searchable_or_accessible(): void
    {
        $this->get('/katalog?q=Pelanggan+Uji')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Public/Catalog')
                ->missing('transactions')
                ->missing('customer_name'));

        $this->get('/admin/sales/payments')->assertRedirect(route('admin.login'));
        $this->get('/storage/private/sales/1/proof.pdf')->assertNotFound();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function draftPayload(array $overrides = []): array
    {
        return array_replace_recursive([
            'order_date' => today()->toDateString(),
            'invoice_date' => today()->toDateString(),
            'channel' => 'manual',
            'customer_name' => 'Pelanggan Uji',
            'customer_type' => 'company',
            'customer_contact' => '021-555000',
            'customer_address' => 'Alamat uji',
            'document_number' => 'DOC-TEST',
            'external_order_number' => '',
            'external_reference_url' => '',
            'notes' => '',
            'payment_term_days' => 30,
            'due_date' => today()->addDays(30)->toDateString(),
            'transaction_discount' => 0,
            'extra_charges' => 0,
            'items' => [[
                'product_id' => '',
                'sku' => '',
                'product_name' => 'Item Bebas Uji',
                'brand' => '',
                'model' => '',
                'quantity' => '1',
                'unit' => 'unit',
                'unit_price' => 1000,
                'line_discount' => 0,
                'cost_unit_price' => '',
            ]],
            'tax_components' => [],
        ], $overrides);
    }
}
