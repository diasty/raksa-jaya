<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

<p align="center">
<a href="https://github.com/laravel/framework/actions"><img src="https://github.com/laravel/framework/workflows/tests/badge.svg" alt="Build Status"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/dt/laravel/framework" alt="Total Downloads"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/v/laravel/framework" alt="Latest Stable Version"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/l/laravel/framework" alt="License"></a>
</p>

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

You may also try the [Laravel Bootcamp](https://bootcamp.laravel.com), where you will be guided through building a modern Laravel application from scratch.

If you don't feel like reading, [Laracasts](https://laracasts.com) can help. Laracasts contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

## Laravel Sponsors

We would like to extend our thanks to the following sponsors for funding Laravel development. If you are interested in becoming a sponsor, please visit the [Laravel Partners program](https://partners.laravel.com).

### Premium Partners

- **[Vehikl](https://vehikl.com/)**
- **[Tighten Co.](https://tighten.co)**
- **[WebReinvent](https://webreinvent.com/)**
- **[Kirschbaum Development Group](https://kirschbaumdevelopment.com)**
- **[64 Robots](https://64robots.com)**
- **[Curotec](https://www.curotec.com/services/technologies/laravel/)**
- **[Cyber-Duck](https://cyber-duck.co.uk)**
- **[DevSquad](https://devsquad.com/hire-laravel-developers)**
- **[Jump24](https://jump24.co.uk)**
- **[Redberry](https://redberry.international/laravel/)**
- **[Active Logic](https://activelogic.com)**
- **[byte5](https://byte5.de)**
- **[OP.GG](https://op.gg)**

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).

## Admin

The admin panel is available at `/admin/login`. Configure `ADMIN_NAME`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD` in `.env`, then run:

```bash
php artisan db:seed --class=AdminUserSeeder
php artisan storage:link
```

The account can manage categories and products, including their images. Uploaded images are stored on Laravel's public disk.

The public `/katalog` page lists active products and supports searching by product details, filtering by category/brand/featured status, and pagination.

To insert the example Lenovo LOQ 17IAX10 catalog item, run `php artisan db:seed --class=ExampleCatalogProductSeeder`.

For Laragon, set the site's document root to the project's `public` directory when possible. A root rewrite is also included for local virtual hosts that still point to the project directory.

## Transaksi penjualan

Fitur transaksi tersedia hanya di panel admin pada **Transaksi** (`/admin/sales`). Setelah deploy, jalankan `php artisan migrate`. Catatan `E-KATALOG` dimasukkan manual oleh staf berdasarkan dokumen yang benar; fitur ini tidak terhubung ke API atau sinkronisasi platform. Website publik tetap katalog/profil tanpa checkout.

Draft dapat diubah sebelum dikonfirmasi. Sesudah konfirmasi, koreksi dan retur dicatat sebagai nota kredit; pembayaran parsial, verifikasi, status pemenuhan, HPP, serta audit trail disimpan terpisah. HPP tidak diambil dari harga katalog dan laporan laba harus dianggap sementara selama biaya item belum lengkap. Pajak dicatat manual per transaksi dan bukan penetapan tarif otomatis.

Dokumen pendukung disimpan di `storage/app/private/sales` dan hanya dapat diunduh melalui rute admin terotorisasi. Invoice, kuitansi, dan ringkasan laporan menyediakan tindakan **Cetak / Simpan sebagai PDF** pada dialog cetak browser. Identitas cetak dapat diatur lewat `SALES_COMPANY_NAME`, `SALES_COMPANY_ADDRESS`, dan `SALES_COMPANY_CONTACT` pada `.env`.

## Peran panel

- **Admin**: mengelola seluruh dashboard, katalog, produk, kategori, dan transaksi.
- **Staf Penjualan** (`sales`): membuat, melihat transaksi yang dibuatnya, mengubah draft, mengonfirmasi, membatalkan, mengelola pemenuhan, serta dokumen transaksinya.
- **Keuangan** (`finance`): melihat transaksi, mencatat/memverifikasi pembayaran, membuat koreksi dan nota kredit, serta mengakses laporan/dokumen keuangan.
- **Viewer** (`viewer`): hanya melihat dashboard dan ekspor laporan agregat yang diizinkan; tidak dapat membuka daftar/detail pelanggan, pembayaran, biaya, HPP, dokumen, atau data pajak rinci.

Aturan ditegakkan di server melalui middleware, Gate, dan `SalesTransactionPolicy`; menyembunyikan navigasi bukan kontrol akses. Role tidak dapat ditambahkan melalui registrasi publik.

## Keuangan dan pajak

Submenu Admin mencakup Dashboard > Ringkasan; Transaksi > Semua, Manual, E-Katalog, Pembayaran & Piutang, Retur/Koreksi; Keuangan > Biaya, HPP, Ringkasan Laba, Arus Kas, Laporan per Periode; dan Pajak > Pengaturan, Rekap PPN/PPh, Bukti Potong/Pungut, Rekonsiliasi. Staf Penjualan hanya melihat transaksi sesuai kewenangan; Viewer hanya memperoleh laporan agregat. Halaman transaksi, biaya, HPP, pajak rinci, cetak, ekspor, dan dokumen tetap dilindungi di server.

Laporan modul ini merupakan laporan operasional sederhana. HPP, biaya, pembayaran, atau pajak yang belum lengkap ditandai **PERHITUNGAN SEMENTARA**. PPN tidak otomatis dihitung atau dikurangkan sebagai laba, PPh badan/PPh Final tidak otomatis diasumsikan, dan tidak ada integrasi DJP atau filing otomatis. Konfigurasi dan aturan pajak harus diverifikasi personel berwenang berdasarkan ketentuan yang dikonsultasikan dengan akuntan/konsultan pajak. Role tidak dapat ditambahkan melalui registrasi publik.

### Pemeriksaan modul transaksi dan keuangan

Jalankan tes terfokus dengan `php artisan test tests/Feature/Admin/SalesTransactionTest.php tests/Feature/Admin/FinanceTest.php` pada database tes terisolasi. Tes memakai data fiktif dan transaksi database; jangan mengarahkan konfigurasi PHPUnit ke database produksi.

Checklist manual setelah login:

1. Masuk sebagai Admin, Staf Penjualan, Keuangan, dan Viewer. Pastikan masing-masing hanya melihat menu yang sesuai; Viewer tidak dapat membuka URL daftar transaksi, pembayaran, biaya, HPP, dokumen, atau pajak rinci secara langsung.
2. Buat transaksi MANUAL dan E-KATALOG dari dokumen fiktif, periksa nomor internal unik dan nomor eksternal terpisah; coba referensi eksternal duplikat pada kanal yang sama.
3. Buat item katalog dan item bebas sesuai izin, isi diskon, biaya tambahan dan HPP. Ubah nama/harga katalog setelah transaksi disimpan, lalu pastikan snapshot transaksi tidak berubah. Coba simpan transaksi dengan HPP kosong dan pastikan laporan menampilkan status sementara.
4. Konfirmasi transaksi, catat pembayaran parsial berulang, klik simpan ulang dengan kunci permintaan yang sama, lalu lunasi. Pastikan pembayaran tidak ganda dan tidak dapat melebihi saldo.
5. Catat retur/koreksi dengan alasan; pastikan nota kredit dan audit trail tersimpan, bukan hard delete, dan retur mengurangi penjualan pada tanggal nota kredit.
6. Unggah dokumen PDF/JPG/PNG. Pastikan file berada di disk privat, dapat diunduh oleh role yang berwenang, dan ditolak untuk role lain serta tipe/ukuran yang tidak valid.
7. Catat biaya dan data pajak fiktif dengan status pending/verified/reconciled. Uji periode berlaku, konfigurasi non-PKP, bukti pemungutan instansi, serta angka pecahan/pembulatan. Pastikan tidak ada perhitungan pajak otomatis atau filing eksternal.
8. Bandingkan penjualan, pembayaran masuk, piutang, HPP, biaya, dan arus kas pada periode yang sama. Pastikan laporan tidak menggandakan angka karena beberapa item, pembayaran, atau baris pajak; uji cetak dan ekspor CSV/XLSX dengan filter yang sama.
