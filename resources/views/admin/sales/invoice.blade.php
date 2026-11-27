<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $documentType === 'receipt' ? 'Kuitansi' : 'Invoice' }} {{ $transaction->transaction_number }}</title>
    <style>
        body { color: #172033; font: 14px Arial, sans-serif; margin: 32px auto; max-width: 900px; padding: 0 24px; }
        h1, h2, p { margin: 0; } h1 { font-size: 24px; } .muted { color: #5b6475; }
        .top, .row { display: flex; justify-content: space-between; gap: 20px; } .top { border-bottom: 2px solid #1d4ed8; padding-bottom: 18px; }
        .details { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin: 24px 0; }
        .label { color: #667085; font-size: 12px; margin-bottom: 4px; } .value { white-space: pre-line; }
        table { border-collapse: collapse; margin: 20px 0; width: 100%; } th, td { border-bottom: 1px solid #dbe1ea; padding: 10px 8px; text-align: left; }
        th { background: #f5f7fa; font-size: 12px; text-transform: uppercase; } .right { text-align: right; }
        .totals { margin-left: auto; max-width: 340px; } .totals .row { border-bottom: 1px solid #e6eaf0; padding: 7px 0; } .grand { border-top: 2px solid #172033; font-size: 17px; font-weight: bold; margin-top: 5px; padding-top: 10px !important; }
        .actions { margin: 20px 0; } button { background: #1d4ed8; border: 0; border-radius: 6px; color: white; cursor: pointer; padding: 10px 18px; }
        .signature { display: grid; grid-template-columns: 1fr 1fr; gap: 80px; margin-top: 70px; text-align: center; }
        .signature div { border-top: 1px solid #596273; padding-top: 8px; } .note { margin-top: 28px; }
        @media print { body { margin: 0; max-width: none; padding: 0; } .actions { display: none; } }
    </style>
</head>
<body>
    <div class="actions"><button onclick="window.print()">Cetak / Simpan sebagai PDF</button></div>
    <header class="top">
        <div>
            <h1>{{ $company['company_name'] }}</h1>
            @if ($company['company_address']) <p class="muted" style="margin-top: 6px">{{ $company['company_address'] }}</p> @endif
            @if ($company['company_contact']) <p class="muted" style="margin-top: 4px">{{ $company['company_contact'] }}</p> @endif
        </div>
        <div style="text-align: right">
            <h1>{{ $documentType === 'receipt' ? 'KUITANSI' : 'INVOICE PENJUALAN' }}</h1>
            <p style="margin-top: 8px">{{ $transaction->transaction_number }}</p>
            @if ($transaction->document_number) <p class="muted" style="margin-top: 4px">Dokumen: {{ $transaction->document_number }}</p> @endif
        </div>
    </header>

    <section class="details">
        <div><p class="label">Pelanggan</p><p class="value"><strong>{{ $transaction->customer_name }}</strong><br>{{ ucfirst($transaction->customer_type) }}<br>{{ $transaction->customer_contact }}<br>{{ $transaction->customer_address }}</p></div>
        <div>
            <p class="label">Informasi transaksi</p>
            <p class="value">Tanggal pemesanan: {{ $transaction->order_date?->format('d-m-Y') }}<br>
                Tanggal invoice: {{ $transaction->invoice_date?->format('d-m-Y') ?? '—' }}<br>
                Kanal: {{ strtoupper($transaction->channel) }}<br>
                Nomor pesanan eksternal: {{ $transaction->external_order_number ?? '—' }}<br>
                Jatuh tempo: {{ $transaction->due_date?->format('d-m-Y') ?? '—' }}
            </p>
        </div>
    </section>

    <table>
        <thead><tr><th>Item</th><th class="right">Kuantitas</th><th class="right">Harga/unit (IDR)</th><th class="right">Diskon (IDR)</th><th class="right">Total (IDR)</th></tr></thead>
        <tbody>
        @foreach ($transaction->items as $item)
            <tr>
                <td>{{ $item->product_name }}<br><span class="muted">{{ trim(($item->brand ?? '').' '.($item->model ?? '').' '.($item->sku ?? '')) }}</span></td>
                <td class="right">{{ number_format((float) $item->quantity, 3, ',', '.') }} {{ $item->unit }}</td>
                <td class="right">{{ number_format($item->unit_price, 0, ',', '.') }}</td>
                <td class="right">{{ number_format($item->line_discount + $item->transaction_discount_allocated, 0, ',', '.') }}</td>
                <td class="right">{{ number_format($item->line_total, 0, ',', '.') }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>

    <section class="totals">
        <div class="row"><span>Subtotal</span><strong>Rp {{ number_format($transaction->subtotal, 0, ',', '.') }}</strong></div>
        <div class="row"><span>Diskon item</span><strong>− Rp {{ number_format($transaction->line_discount_total + $transaction->discount_total, 0, ',', '.') }}</strong></div>
        <div class="row"><span>Biaya tambahan</span><strong>Rp {{ number_format($transaction->extra_charge_total, 0, ',', '.') }}</strong></div>
        @foreach ($transaction->taxComponents as $tax)
            <div class="row"><span>{{ $tax->name }}</span><strong>Rp {{ number_format($tax->amount, 0, ',', '.') }}</strong></div>
        @endforeach
        <div class="row grand"><span>Total transaksi</span><strong>Rp {{ number_format($transaction->grand_total, 0, ',', '.') }}</strong></div>
        <div class="row"><span>Pembayaran terverifikasi</span><strong>Rp {{ number_format($transaction->verifiedPaymentsTotal(), 0, ',', '.') }}</strong></div>
        <div class="row"><span>Nota kredit</span><strong>Rp {{ number_format($transaction->creditsTotal(), 0, ',', '.') }}</strong></div>
        <div class="row"><span>{{ $balanceDue < 0 ? 'Kredit pelanggan' : 'Sisa tagihan' }}</span><strong>Rp {{ number_format(abs($balanceDue), 0, ',', '.') }}</strong></div>
    </section>

    @if ($documentType === 'receipt' && $transaction->payments->isNotEmpty())
        <h2 style="font-size: 16px; margin-top: 28px">Rincian pembayaran</h2>
        <table>
            <thead><tr><th>Tanggal</th><th>Nomor</th><th>Metode</th><th class="right">Jumlah (IDR)</th><th>Status</th></tr></thead>
            <tbody>
            @foreach ($transaction->payments as $payment)
                <tr><td>{{ $payment->payment_date?->format('d-m-Y') }}</td><td>{{ $payment->payment_number }}</td><td>{{ $payment->method }}</td><td class="right">{{ number_format($payment->amount, 0, ',', '.') }}</td><td>{{ $payment->is_verified ? 'Terverifikasi' : 'Menunggu verifikasi' }}</td></tr>
            @endforeach
            </tbody>
        </table>
    @endif

    @if ($transaction->notes) <p class="note"><strong>Keterangan:</strong> {{ $transaction->notes }}</p> @endif
    <p class="note muted">Dokumen ini merupakan ringkasan transaksi. Dokumen ini bukan faktur pajak.</p>
    <div class="signature"><div>Pelanggan</div><div>{{ $company['company_name'] }}</div></div>
</body>
</html>
