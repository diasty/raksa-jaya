<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Ringkasan transaksi penjualan</title>
    <style>
        body { color: #172033; font: 13px Arial, sans-serif; margin: 28px auto; max-width: 1100px; padding: 0 20px; }
        h1 { font-size: 22px; margin-bottom: 6px; } .muted { color: #667085; } .actions { margin: 18px 0; }
        button { background: #1d4ed8; border: 0; border-radius: 5px; color: white; padding: 9px 16px; }
        .stats { display: flex; flex-wrap: wrap; gap: 20px; margin: 20px 0; } .stats div { border: 1px solid #dbe1ea; padding: 12px; min-width: 170px; }
        table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #dbe1ea; padding: 7px; text-align: left; } th { background: #f5f7fa; }
        .right { text-align: right; }
        @media print { body { margin: 0; max-width: none; padding: 0; } .actions { display: none; } }
    </style>
</head>
<body>
    <div class="actions"><button onclick="window.print()">Cetak / Simpan sebagai PDF</button></div>
    <h1>Ringkasan transaksi penjualan</h1>
    <p>{{ $company['company_name'] }}</p>
    <p class="muted">Rentang tanggal: {{ $filters['from'] ?? 'awal' }} s.d. {{ $filters['to'] ?? 'sekarang' }} · Dicetak {{ now()->format('d-m-Y H:i') }}</p>
    <section class="stats">
        <div>Jumlah baris<br><strong>{{ number_format($rowCount, 0, ',', '.') }}</strong></div>
        <div>Nilai transaksi bersih<br><strong>Rp {{ number_format($totalValue, 0, ',', '.') }}</strong></div>
        <div>Pembayaran terverifikasi<br><strong>Rp {{ number_format($totalReceived, 0, ',', '.') }}</strong></div>
        <div>Piutang berjalan<br><strong>Rp {{ number_format($totalReceivable, 0, ',', '.') }}</strong></div>
    </section>
    <p class="muted">Jumlah baris dan total di atas mengikuti filter yang dipilih. Nilai transaksi bukan otomatis pendapatan yang diakui.</p>
    <table>
        <thead><tr><th>No.</th><th>Tanggal</th><th>Nomor transaksi</th><th>Pelanggan</th><th>Kanal</th><th>Status</th><th class="right">Nilai bersih (IDR)</th><th class="right">Dibayar (IDR)</th></tr></thead>
        <tbody>
        @foreach ($transactions as $index => $transaction)
            <tr>
                <td>{{ $index + 1 }}</td>
                <td>{{ $transaction->order_date?->format('d-m-Y') }}</td>
                <td>{{ $transaction->transaction_number }}</td>
                <td>{{ $transaction->customer_name }}</td>
                <td>{{ strtoupper($transaction->channel) }}</td>
                <td>{{ $transaction->status }}</td>
                <td class="right">{{ number_format(in_array($transaction->status, ['draft', 'cancelled'], true) ? 0 : $transaction->grand_total - (int) $transaction->credits_sum, 0, ',', '.') }}</td>
                <td class="right">{{ number_format((int) $transaction->verified_payments_sum, 0, ',', '.') }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>
</body>
</html>
