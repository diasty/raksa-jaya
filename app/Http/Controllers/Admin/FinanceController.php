<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FinanceAccount;
use App\Models\FinanceAuditEvent;
use App\Models\FinanceExpense;
use App\Models\TaxConfig;
use App\Models\TaxRule;
use App\Models\TaxTransaction;
use App\Services\FinanceReportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinanceController extends Controller
{
    public function dashboard(Request $request, FinanceReportService $reports): Response
    {
        abort_unless($request->user()?->can('viewFinance'), 403);
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'channel' => ['nullable', 'in:manual,ekatalog'],
        ]);
        $report = $reports->dashboard([
            'from' => $filters['from'] ?? null,
            'to' => $filters['to'] ?? null,
            'channel' => $filters['channel'] ?? null,
        ]);

        return Inertia::render('Admin/Finance/Dashboard', [
            'report' => $report,
            'section' => $request->route('section', 'summary'),
            'filters' => [
                'from' => $filters['from'] ?? '',
                'to' => $filters['to'] ?? '',
                'channel' => $filters['channel'] ?? '',
            ],
            'permissions' => [
                'manage' => $request->user()->can('manageFinance'),
                'tax' => $request->user()->can('configureTax'),
                'export' => $request->user()->can('exportFinance'),
            ],
        ]);
    }

    public function expenses(Request $request): Response
    {
        abort_unless($request->user()?->can('viewExpenses'), 403);
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'q' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'in:draft,posted,verified,cancelled'],
            'expense_type' => ['nullable', 'in:operating,expense,purchase_inventory,purchase_asset,other_expense,other_income'],
        ]);
        $expenses = FinanceExpense::query()
            ->with(['account:id,name,code', 'salesTransaction:id,transaction_number'])
            ->when($filters['from'] ?? null, fn ($query, $from) => $query->whereDate('transaction_date', '>=', $from))
            ->when($filters['to'] ?? null, fn ($query, $to) => $query->whereDate('transaction_date', '<=', $to))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['expense_type'] ?? null, fn ($query, $type) => $query->where('expense_type', $type))
            ->when($filters['q'] ?? null, fn ($query, $search) => $query->where(fn ($inner) => $inner
                ->where('vendor_name', 'like', "%{$search}%")
                ->orWhere('document_number', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")))
            ->latest('transaction_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Finance/Expenses', [
            'expenses' => $expenses,
            'accounts' => FinanceAccount::query()->active()->orderBy('code')->get(['id', 'code', 'name', 'type']),
            'filters' => $filters,
            'permissions' => [
                'manage' => $request->user()->can('manageFinance'),
            ],
        ]);
    }

    public function cogs(Request $request): Response
    {
        abort_unless($request->user()?->can('viewExpenses'), 403);
        $transactions = \App\Models\SalesTransaction::query()
            ->with('items:id,sales_transaction_id,sku,product_name,quantity,unit,cost_unit_price')
            ->whereNotIn('status', ['draft', 'cancelled'])
            ->latest('order_date')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/Finance/Cogs', [
            'transactions' => $transactions->through(fn ($transaction) => [
                'id' => $transaction->id,
                'transaction_number' => $transaction->transaction_number,
                'order_date' => $transaction->order_date?->format('Y-m-d'),
                'cost_complete' => $transaction->cost_complete,
                'cost_total' => $transaction->cost_total,
                'items' => $transaction->items->map(fn ($item) => [
                    'sku' => $item->sku,
                    'name' => $item->product_name,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'cost_unit_price' => $item->cost_unit_price,
                ])->values(),
            ]),
        ]);
    }

    public function storeExpense(Request $request): RedirectResponse
    {
        abort_unless($request->user()?->can('manageFinance'), 403);
        $data = $request->validate([
            'idempotency_key' => ['required', 'uuid'],
            'transaction_date' => ['required', 'date', 'before_or_equal:today'],
            'vendor_name' => ['required', 'string', 'max:255'],
            'document_number' => ['nullable', 'string', 'max:150'],
            'account_id' => ['required', 'integer', 'exists:finance_accounts,id'],
            'expense_type' => ['required', 'in:operating,expense,purchase_inventory,purchase_asset,other_expense,other_income'],
            'description' => ['nullable', 'string', 'max:5000'],
            'amount' => ['required', 'numeric', 'gt:0', 'decimal:0,6'],
            'payment_method' => ['required', 'in:cash,transfer,card,other'],
            'payment_reference' => ['nullable', 'string', 'max:150'],
            'link_type' => ['nullable', 'in:transaction,product'],
            'sales_transaction_id' => ['nullable', 'integer', 'exists:sales_transactions,id'],
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
        ]);

        if (! empty($data['link_type']) && $data['link_type'] === 'transaction' && empty($data['sales_transaction_id'])) {
            throw ValidationException::withMessages(['sales_transaction_id' => 'Pilih transaksi yang terkait.']);
        }
        if (! empty($data['link_type']) && $data['link_type'] === 'product' && empty($data['product_id'])) {
            throw ValidationException::withMessages(['product_id' => 'Pilih produk yang terkait.']);
        }

        DB::transaction(function () use ($request, $data) {
            $existing = FinanceExpense::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                return;
            }
            $documentPath = null;
            $documentName = null;
            if ($request->hasFile('document')) {
                $file = $request->file('document');
                $documentPath = $file->store('finance-expenses', 'sales-private');
                $documentName = basename(str_replace('\\', '/', $file->getClientOriginalName()));
            }

            $expense = FinanceExpense::query()->create([
                ...$data,
                'document_path' => $documentPath,
                'document_name' => $documentName,
                'status' => 'draft',
                'created_by' => $request->user()->id,
            ]);
            $this->audit('FinanceExpense', $expense->id, $request->user()->id, 'expense_created', null, $expense->toArray());
        });

        return back()->with('success', 'Pengeluaran/pembelian berhasil dicatat sebagai draft.');
    }

    public function verifyExpense(Request $request, FinanceExpense $expense): RedirectResponse
    {
        abort_unless($request->user()?->can('manageFinance'), 403);
        if ($expense->status !== 'draft') {
            throw ValidationException::withMessages(['status' => 'Hanya pengeluaran draft yang dapat diposting.']);
        }

        DB::transaction(function () use ($request, $expense) {
            $locked = FinanceExpense::query()->lockForUpdate()->findOrFail($expense->id);
            $before = $locked->toArray();
            $locked->status = 'verified';
            $locked->verified_by = $request->user()->id;
            $locked->verified_at = now();
            $locked->save();
            $this->audit('FinanceExpense', $locked->id, $request->user()->id, 'expense_verified', $before, $locked->toArray());
        });

        return back()->with('success', 'Pengeluaran/pembelian telah diverifikasi dan masuk laporan sesuai jenisnya.');
    }

    public function tax(Request $request, ?string $section = null): Response
    {
        abort_unless($request->user()?->can('viewTaxDetails'), 403);
        $section = $section ?? 'settings';
        $config = TaxConfig::query()->latest('effective_from')->first();
        $rules = TaxRule::query()->latest('effective_from')->get();
        $transactions = TaxTransaction::query()
            ->with(['salesTransaction:id,transaction_number', 'expense:id,document_number,vendor_name'])
            ->when($section === 'vat', fn ($query) => $query->whereIn('tax_type', ['vat_output', 'vat_input']))
            ->when($section === 'pph', fn ($query) => $query->whereIn('tax_type', ['withholding_income_tax', 'self_assessment_income_tax']))
            ->when($section === 'withholding', fn ($query) => $query->whereIn('tax_role', ['withheld_by_other_party', 'withheld_by_company']))
            ->when($section === 'reconciliation', fn ($query) => $query->whereIn('status', ['pending', 'verified', 'reconciled']))
            ->latest('tax_date')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/Finance/Tax', [
            'config' => $config,
            'rules' => $rules,
            'transactions' => $transactions,
            'section' => $section,
            'permissions' => [
                'manage' => $request->user()->can('manageFinance'),
                'configure' => $request->user()->can('configureTax'),
                'verify' => $request->user()->can('verifyTax'),
            ],
        ]);
    }

    public function storeTaxConfig(Request $request): RedirectResponse
    {
        abort_unless($request->user()?->can('configureTax'), 403);
        $data = $request->validate([
            'is_pkp' => ['required', 'boolean'],
            'pph_regime' => ['required', 'in:not_verified,pph22,pph23,pph25,pph_final_verified,corporate_income_tax'],
            'entity_name' => ['required', 'string', 'max:255'],
            'npwp' => ['nullable', 'string', 'max:30'],
            'transaction_object_policy' => ['nullable', 'string', 'max:5000'],
            'withholding_identity' => ['nullable', 'string', 'max:5000'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'effective_from' => ['required', 'date'],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'source_reference' => ['nullable', 'string', 'max:5000'],
        ]);

        $config = TaxConfig::query()->create([
            ...$data,
            'status' => 'draft',
            'set_by' => $request->user()->id,
        ]);
        $this->audit('TaxConfig', $config->id, $request->user()->id, 'tax_config_changed', null, $config->toArray());

        return back()->with('success', 'Konfigurasi pajak disimpan sebagai draft dan belum dianggap sebagai ketentuan yang diverifikasi.');
    }

    public function verifyTaxConfig(Request $request, TaxConfig $config): RedirectResponse
    {
        abort_unless($request->user()?->can('verifyTax'), 403);
        $reason = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:2000']]);
        $before = $config->toArray();
        $config->status = 'verified';
        $config->verified_by = $request->user()->id;
        $config->verified_at = now();
        $config->save();
        $this->audit('TaxConfig', $config->id, $request->user()->id, 'tax_config_verified', $before, $config->toArray(), $reason['reason']);

        return back()->with('success', 'Konfigurasi pajak ditandai diverifikasi. Laporan masih bukan SPT final.');
    }

    public function storeTaxRule(Request $request): RedirectResponse
    {
        abort_unless($request->user()?->can('configureTax'), 403);
        $data = $request->validate([
            'tax_type' => ['required', 'in:vat_output,vat_input,withholding_income_tax,self_assessment_income_tax,other'],
            'name' => ['required', 'string', 'max:150'],
            'dpp_method' => ['required', 'in:nominal,dpp_value,dpp_nilai_lain,exempt,verified_manual'],
            'nominal_rate' => ['nullable', 'numeric', 'min:0', 'max:100', 'decimal:0,6'],
            'channel' => ['required', 'in:all,manual,ekatalog'],
            'is_active' => ['required', 'boolean'],
            'is_automatic' => ['required', 'boolean'],
            'effective_from' => ['required', 'date'],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'source_reference' => ['nullable', 'string', 'max:5000'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);
        $rule = TaxRule::query()->create([...$data, 'set_by' => $request->user()->id]);
        $this->audit('TaxRule', $rule->id, $request->user()->id, 'tax_rule_created', null, $rule->toArray());

        return back()->with('success', 'Aturan pajak disimpan. Nilainya hanya digunakan setelah diverifikasi dan sesuai masa berlaku.');
    }

    public function storeTaxTransaction(Request $request): RedirectResponse
    {
        abort_unless($request->user()?->can('manageFinance'), 403);
        $data = $request->validate([
            'idempotency_key' => ['required', 'uuid'],
            'tax_date' => ['required', 'date', 'before_or_equal:today'],
            'tax_type' => ['required', 'in:vat_output,vat_input,withholding_income_tax,self_assessment_income_tax,other'],
            'tax_role' => ['required', 'in:output,input,withheld_by_other_party,withheld_by_company,paid_self,credit,expense'],
            'channel' => ['required', 'in:manual,ekatalog'],
            'dpp' => ['required', 'numeric', 'min:0', 'decimal:0,6'],
            'rate' => ['required', 'numeric', 'min:0', 'max:100', 'decimal:0,6'],
            'amount' => ['required', 'numeric', 'min:0', 'decimal:0,6'],
            'document_number' => ['nullable', 'string', 'max:150'],
            'proof_number' => ['nullable', 'string', 'max:150'],
            'counterparty' => ['nullable', 'string', 'max:255'],
            'withholding_status' => ['nullable', 'in:dipungut_instansi,dipotong_pihak_lain,dipotong_perusahaan,disetor_sendiri,belum_ada_bukti'],
            'sales_transaction_id' => ['nullable', 'integer', 'exists:sales_transactions,id'],
            'expense_id' => ['nullable', 'integer', 'exists:finance_expenses,id'],
            'tax_rule_id' => ['nullable', 'integer', 'exists:tax_rules,id'],
            'reconciliation_note' => ['nullable', 'string', 'max:5000'],
        ]);
        $existing = TaxTransaction::query()->where('idempotency_key', $data['idempotency_key'])->first();
        if ($existing) {
            return back()->with('success', 'Data pajak sudah pernah dicatat; permintaan ganda diabaikan.');
        }

        $tax = TaxTransaction::query()->create([
            ...$data,
            'status' => 'pending',
            'created_by' => $request->user()->id,
        ]);
        $this->audit('TaxTransaction', $tax->id, $request->user()->id, 'tax_transaction_created', null, $tax->toArray());

        return back()->with('success', 'Data pajak dicatat sebagai belum diverifikasi.');
    }

    public function verifyTaxTransaction(Request $request, TaxTransaction $tax): RedirectResponse
    {
        abort_unless($request->user()?->can('verifyTax'), 403);
        $data = $request->validate([
            'status' => ['required', 'in:verified,reconciled'],
            'reason' => ['nullable', 'string', 'max:2000'],
        ]);
        $before = $tax->toArray();
        $tax->status = $data['status'];
        $tax->verified_by = $request->user()->id;
        $tax->verified_at = now();
        $tax->reconciliation_note = $data['reason'] ?? $tax->reconciliation_note;
        $tax->save();
        $this->audit('TaxTransaction', $tax->id, $request->user()->id, 'tax_transaction_'.$data['status'], $before, $tax->toArray(), $data['reason'] ?? null);

        return back()->with('success', 'Status pajak diperbarui dan dicatat pada audit trail.');
    }

    public function export(Request $request): StreamedResponse|BinaryFileResponse
    {
        abort_unless($request->user()?->can('exportFinance'), 403);
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'format' => ['required', 'in:csv,xlsx'],
        ]);
        $reportService = app(FinanceReportService::class);
        $report = $reportService->dashboard(['from' => $data['from'] ?? null, 'to' => $data['to'] ?? null]);
        $filename = 'laporan-keuangan-'.now()->format('Ymd-His').'.'.$data['format'];
        $rows = [
            ['Basis laporan', 'Operasional sederhana; bukan pembukuan akuntansi formal'],
            ['Rentang', ($data['from'] ?? 'awal').' s.d. '.($data['to'] ?? 'sekarang')],
            ['Mata uang', 'IDR'],
            ['Pembuat laporan', $request->user()->name],
            ['Status', $report['temporary'] ? 'PERHITUNGAN SEMENTARA' : 'Data utama lengkap'],
            ['Komponen', 'Nilai (IDR)', 'Sumber'],
            ['Penjualan bruto', $report['gross_sales'], 'Transaksi dikonfirmasi, dibayar sebagian, lunas; kredit dalam periode dipisahkan'],
            ['Retur/diskon', $report['returns_and_discounts'], 'Nota kredit periode'],
            ['Penjualan bersih', $report['net_sales'], 'Penjualan bruto - retur/diskon'],
            ['HPP', $report['cogs'], 'Cost snapshot pada transaksi lengkap'],
            ['Laba kotor', $report['gross_profit'], 'Penjualan bersih - HPP'],
            ['Biaya operasional', $report['operating_expenses'], 'Pengeluaran terverifikasi bertipe operasional'],
            ['Laba operasional', $report['operating_profit'], 'Laba kotor - biaya operasional'],
            ['Laba sebelum pajak estimasi', $report['pre_tax_profit_estimate'], 'Laba operasional + pendapatan lain - beban lain'],
            ['Pembayaran masuk terverifikasi', $report['verified_incoming_payments'], 'Pembayaran dengan is_verified=true'],
            ['Arus kas keluar', $report['outgoing_cash'], 'Pengeluaran terverifikasi berdasarkan uang dibayar'],
            ['Piutang', $report['receivable'], 'Saldo transaksi belum dibayar'],
            ['Pajak estimasi belum direkonsiliasi', $report['pending_tax_unreconciled'], 'Tax transaction berstatus pending'],
        ];
        foreach ($report['temporary_reasons'] as $reason) {
            $rows[] = ['Alasan sementara', $reason, 'Status kelengkapan data'];
        }

        if ($data['format'] === 'csv') {
            return response()->streamDownload(function () use ($rows) {
                $output = fopen('php://output', 'w');
                fwrite($output, "\xEF\xBB\xBF");
                foreach ($rows as $row) {
                    fputcsv($output, $row);
                }
                fclose($output);
            }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
        }

        $path = tempnam(sys_get_temp_dir(), 'finance-report-');
        $zip = new \ZipArchive;
        $zip->open($path, \ZipArchive::OVERWRITE);
        $sheetRows = '';
        foreach ($rows as $rowIndex => $row) {
            $cells = '';
            foreach (array_values($row) as $columnIndex => $value) {
                $column = chr(65 + $columnIndex);
                $text = htmlspecialchars((string) $value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
                $cells .= '<c r="'.$column.($rowIndex + 1).'" t="inlineStr"><is><t xml:space="preserve">'.$text.'</t></is></c>';
            }
            $sheetRows .= '<row r="'.($rowIndex + 1).'">'.$cells.'</row>';
        }
        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
        $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
        $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Keuangan" sheetId="1" r:id="rId1"/></sheets></workbook>');
        $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
        $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'.$sheetRows.'</sheetData></worksheet>');
        $zip->close();

        return response()->download($path, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend(true);
    }

    public function print(Request $request, FinanceReportService $reports)
    {
        abort_unless($request->user()?->can('viewFinance'), 403);
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);
        $report = $reports->dashboard(['from' => $filters['from'] ?? null, 'to' => $filters['to'] ?? null]);

        return response()->view('admin.finance.report', [
            'report' => $report,
            'filters' => $filters,
            'preparedBy' => $request->user()->name,
        ]);
    }

    /**
     * @param  array<string, mixed>|null  $before
     * @param  array<string, mixed>|null  $after
     */
    private function audit(string $subjectType, int $subjectId, int $actorId, string $action, ?array $before, ?array $after, ?string $reason = null): void
    {
        FinanceAuditEvent::query()->create([
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'actor_id' => $actorId,
            'action' => $action,
            'before_data' => $before,
            'after_data' => $after,
            'reason' => $reason,
        ]);
    }
}
