<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Laporan Keuangan dan Pajak</title>
    <style>
        body { color: #172033; font: 13px Arial, sans-serif; margin: 28px auto; max-width: 1100px; padding: 0 20px; }
        h1 { font-size: 22px; margin: 0 0 6px; } h2 { font-size: 16px; } .muted { color: #667085; }
        .actions { margin-bottom: 18px; } button { background: #1d4ed8; border: 0; border-radius: 5px; color: white; padding: 9px 16px; }
        .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 20px 0; }
        .stats div { border: 1px solid #dbe1ea; padding: 10px; } table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #dbe1ea; padding: 7px; }
        th { background: #f5f7fa; } .right { text-align: right; } .warning { border: 1px solid #f59e0b; background: #fffbeb; padding: 12px; margin: 16px 0; }
        @media print { body { margin: 0; max-width: none; padding: 0; } .actions { display: none; } }
    </style>
</head>
<body>
    <div class="actions"><button onclick="window.print()">Cetak / Simpan sebagai PDF</button></div>
    <h1>Laporan Keuangan dan Pajak</h1>
    <p>CV. Raksa Jaya Perdana</p>
    <p class="muted">Rentang: {{ $filters['from'] ?? 'awal' }} s.d. {{ $filters['to'] ?? 'sekarang' }} · Dibuat: {{ now()->format('d-m-Y H:i') }} · Mata uang: IDR · Pembuat: {{ $preparedBy }}</p>
    <p class="muted">Basis: operasional sederhana berbasis pengakuan pengeluaran/pendapatan yang tercatat. Bukan pembukuan akuntansi formal atau kesimpulan kepatuhan SAK/SPT.</p>
    @if ($report['temporary'])
        <div class="warning"><strong>PERHITUNGAN SEMENTARA</strong><ul>@foreach ($report['temporary_reasons'] as $reason)<li>{{ $reason }}</li>@endforeach</ul></div>
    @endif
    <section class="stats">
        <div>Penjualan bersih<br><strong>Rp {{ number_format($report['net_sales'], 0, ',', '.') }}</strong></div>
        <div>HPP barang terjual<br><strong>Rp {{ number_format($report['cogs'], 0, ',', '.') }}</strong></div>
        <div>Laba kotor<br><strong>Rp {{ number_format($report['gross_profit'], 0, ',', '.') }}</strong></div>
        <div>Biaya operasional<br><strong>Rp {{ number_format($report['operating_expenses'], 0, ',', '.') }}</strong></div>
        <div>Laba operasional estimasi<br><strong>Rp {{ number_format($report['operating_profit'], 0, ',', '.') }}</strong></div>
        <div>Pembayaran masuk terverifikasi<br><strong>Rp {{ number_format($report['verified_incoming_payments'], 0, ',', '.') }}</strong></div>
        <div>Piutang berjalan<br><strong>Rp {{ number_format($report['receivable'], 0, ',', '.') }}</strong></div>
        <div>Pajak belum direkonsiliasi<br><strong>Rp {{ number_format($report['pending_tax_unreconciled'], 0, ',', '.') }}</strong></div>
    </section>
    <h2>Perincian laba</h2>
    <table>
        <thead><tr><th>Komponen</th><th class="right">Nilai (IDR)</th><th>Sumber dan rumus</th></tr></thead>
        <tbody>
            <tr><td>Penjualan bruto</td><td class="right">{{ number_format($report['gross_sales'], 0, ',', '.') }}</td><td>Transaksi tidak draft/dibatalkan dalam periode</td></tr>
            <tr><td>Retur/diskon</td><td class="right">{{ number_format($report['returns_and_discounts'], 0, ',', '.') }}</td><td>Nota kredit periode</td></tr>
            <tr><td>Penjualan bersih</td><td class="right"><strong>{{ number_format($report['net_sales'], 0, ',', '.') }}</strong></td><td>Penjualan bruto - retur/diskon</td></tr>
            <tr><td>HPP</td><td class="right">{{ number_format($report['cogs'], 0, ',', '.') }}</td><td>HPP snapshot transaksi dengan data lengkap</td></tr>
            <tr><td>Laba kotor</td><td class="right"><strong>{{ number_format($report['gross_profit'], 0, ',', '.') }}</strong></td><td>Penjualan bersih - HPP</td></tr>
            <tr><td>Biaya operasional</td><td class="right">{{ number_format($report['operating_expenses'], 0, ',', '.') }}</td><td>Pengeluaran diverifikasi bertipe operasional</td></tr>
            <tr><td>Laba operasional</td><td class="right"><strong>{{ number_format($report['operating_profit'], 0, ',', '.') }}</strong></td><td>Laba kotor - biaya operasional</td></tr>
            <tr><td>Laba sebelum pajak estimasi</td><td class="right"><strong>{{ number_format($report['pre_tax_profit_estimate'], 0, ',', '.') }}</strong></td><td>Belum merupakan laba pajak final</td></tr>
        </tbody>
    </table>
    <h2>Per kanal</h2>
    <table>
        <thead><tr><th>Kanal</th><th class="right">Transaksi</th><th class="right">Bersih</th><th class="right">HPP</th><th class="right">Laba kotor</th></tr></thead>
        <tbody>@foreach ($report['sales_by_channel'] as $row)<tr><td>{{ $row['channel'] }}</td><td class="right">{{ $row['transactions'] }}</td><td class="right">{{ number_format($row['net_sales'], 0, ',', '.') }}</td><td class="right">{{ number_format($row['cogs'], 0, ',', '.') }}</td><td class="right">{{ number_format($row['gross_profit'], 0, ',', '.') }}</td></tr>@endforeach</tbody>
    </table>
    <h2>Arus kas dan piutang</h2>
    <table>
        <thead><tr><th>Komponen</th><th class="right">Nilai (IDR)</th></tr></thead>
        <tbody>
            <tr><td>Pembayaran masuk terverifikasi</td><td class="right">{{ number_format($report['verified_incoming_payments'], 0, ',', '.') }}</td></tr>
            <tr><td>Arus kas keluar</td><td class="right">{{ number_format($report['outgoing_cash'], 0, ',', '.') }}</td></tr>
            <tr><td>Pergerakan kas bersih</td><td class="right">{{ number_format($report['cash_summary']['net_cash_movement'], 0, ',', '.') }}</td></tr>
        </tbody>
    </table>
    <h2>Umur piutang</h2>
    <table>
        <thead><tr><th>Umur</th><th class="right">Jumlah</th><th class="right">Nilai</th></tr></thead>
        <tbody>@foreach ($report['receivable_aging'] as $row)<tr><td>{{ $row['bucket'] }} hari</td><td class="right">{{ $row['count'] }}</td><td class="right">{{ number_format($row['amount'], 0, ',', '.') }}</td></tr>@endforeach</tbody>
    </table>
    <p class="muted">Catatan pajak: PPN keluaran/masukan, pemotongan/pemungutan PPh, PPh disetor sendiri, dan kredit pajak dipisahkan. Pajak tidak dikurangkan sebagai biaya laba kecuali status/aturan memperlakukan sebagai beban yang sah. Tidak ada pengajuan atau penyetoran otomatis ke DJP.</p>
</body>
</html>
