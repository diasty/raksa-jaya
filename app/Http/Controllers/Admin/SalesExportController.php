<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SalesTransaction;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SalesExportController extends Controller
{
    public function export(Request $request): StreamedResponse|BinaryFileResponse
    {
        abort_unless($request->user()?->can('exportReport', SalesTransaction::class), 403);
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'customer' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'in:draft,confirmed,partially_paid,paid,cancelled,returned'],
            'channel' => ['nullable', 'in:manual,ekatalog'],
            'q' => ['nullable', 'string', 'max:150'],
            'format' => ['required', 'in:csv,xlsx'],
        ]);
        $rows = $this->query($filters)
            ->withSum('creditNotes as credits_sum', 'amount')
            ->withSum(['payments as verified_payments_sum' => fn ($payments) => $payments->where('is_verified', true)], 'amount')
            ->orderBy('order_date')
            ->get();
        $range = sprintf('%s s.d. %s', $filters['from'] ?? 'awal', $filters['to'] ?? 'sekarang');
        $totalValue = $rows->whereNotIn('status', ['draft', 'cancelled'])
            ->sum(fn ($row) => $row->grand_total - (int) $row->credits_sum);
        $filename = 'transaksi-penjualan-'.now()->format('Ymd-His').'.'.$filters['format'];
        $reportRows = [
            ['Rentang tanggal', $range],
            ['Jumlah baris', (string) $rows->count()],
            ['Nilai transaksi bersih (IDR)', (string) $totalValue],
            ['Pembayaran terverifikasi (IDR)', (string) $rows->sum(fn ($row) => (int) $row->verified_payments_sum)],
            ['Nomor', 'Tanggal', 'Pelanggan', 'Kanal', 'Status', 'Nomor pesanan E-Katalog', 'Nilai IDR', 'Terbayar IDR', 'Kredit IDR'],
        ];
        foreach ($rows as $row) {
            $reportRows[] = [
                $row->transaction_number,
                $row->order_date?->format('Y-m-d'),
                $row->customer_name,
                strtoupper($row->channel),
                $row->status,
                $row->external_order_number ?? '',
                (string) (in_array($row->status, ['draft', 'cancelled'], true) ? 0 : $row->grand_total - (int) $row->credits_sum),
                (string) (int) $row->verified_payments_sum,
                (string) (int) $row->credits_sum,
            ];
        }

        if ($filters['format'] === 'csv') {
            return response()->streamDownload(function () use ($reportRows) {
                $output = fopen('php://output', 'w');
                fwrite($output, "\xEF\xBB\xBF");
                foreach ($reportRows as $row) {
                    fputcsv($output, $row);
                }
                fclose($output);
            }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
        }

        return $this->xlsx($reportRows, $filename);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function query(array $filters)
    {
        return SalesTransaction::query()
            ->when($filters['from'] ?? null, fn ($query, $from) => $query->whereDate('order_date', '>=', $from))
            ->when($filters['to'] ?? null, fn ($query, $to) => $query->whereDate('order_date', '<=', $to))
            ->when($filters['customer'] ?? null, fn ($query, $customer) => $query->where('customer_name', 'like', '%'.trim($customer).'%'))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['channel'] ?? null, fn ($query, $channel) => $query->where('channel', $channel))
            ->when($filters['q'] ?? null, function ($query, $search) {
                $search = trim($search);
                $query->where(fn ($inner) => $inner
                    ->where('transaction_number', 'like', "%{$search}%")
                    ->orWhere('external_order_number', 'like', "%{$search}%")
                    ->orWhere('document_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhereHas('payments', fn ($payments) => $payments
                        ->where('payment_number', 'like', "%{$search}%")
                        ->orWhere('reference_number', 'like', "%{$search}%"))
                    ->orWhereHas('creditNotes', fn ($credits) => $credits->where('credit_number', 'like', "%{$search}%")));
            });
    }

    /**
     * @param  array<int, array<int, string|null>>  $rows
     */
    private function xlsx(array $rows, string $filename): BinaryFileResponse
    {
        $path = tempnam(sys_get_temp_dir(), 'sales-report-');
        if ($path === false) {
            throw new \RuntimeException('Tidak dapat menyiapkan file ekspor XLSX.');
        }

        $zip = new \ZipArchive;
        if ($zip->open($path, \ZipArchive::OVERWRITE) !== true) {
            @unlink($path);
            throw new \RuntimeException('Tidak dapat membuat file ekspor XLSX.');
        }

        $sheetRows = '';
        foreach ($rows as $rowIndex => $row) {
            $cells = '';
            foreach (array_values($row) as $columnIndex => $value) {
                $reference = $this->columnName($columnIndex + 1).($rowIndex + 1);
                $text = htmlspecialchars((string) $value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
                $cells .= '<c r="'.$reference.'" t="inlineStr"><is><t xml:space="preserve">'.$text.'</t></is></c>';
            }
            $sheetRows .= '<row r="'.($rowIndex + 1).'">'.$cells.'</row>';
        }

        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            .'<Default Extension="xml" ContentType="application/xml"/>'
            .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            .'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            .'</Types>');
        $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            .'</Relationships>');
        $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            .'<sheets><sheet name="Transaksi" sheetId="1" r:id="rId1"/></sheets></workbook>');
        $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            .'</Relationships>');
        $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'.$sheetRows.'</sheetData></worksheet>');
        $zip->close();

        return response()->download($path, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend(true);
    }

    private function columnName(int $number): string
    {
        $name = '';
        while ($number > 0) {
            $number--;
            $name = chr(65 + ($number % 26)).$name;
            $number = intdiv($number, 26);
        }

        return $name;
    }
}
