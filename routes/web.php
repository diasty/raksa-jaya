<?php

use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\LaporanOperasionalController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\PembelianController;
use App\Http\Controllers\Admin\PemasokController;
use App\Http\Controllers\Admin\PenjualanController;
use App\Http\Controllers\Admin\PengaturanPajakController;
use App\Http\Controllers\Admin\PersediaanController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Public\CatalogController;
use App\Http\Controllers\Public\CatalogProductController;
use App\Models\CompanyProfileSetting;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', function () {
    return Inertia::render('Public/Home');
})->name('home');

Route::get('/profil-perusahaan', function () {
    $imagePath = CompanyProfileSetting::query()->find(1)?->image_path;

    return Inertia::render('Public/CompanyProfile', [
        'imageUrl' => $imagePath
            ? Storage::disk('public')->url($imagePath)
            : asset('images/raksa-jaya-office.png'),
    ]);
})->name('company.profile');

Route::get('/katalog', CatalogController::class)->name('catalog.index');
Route::get('/katalog/{slug}', [CatalogProductController::class, 'show'])->name('catalog.show');

Route::get('/kontak', function () {
    return Inertia::render('Public/Contact');
})->name('contact');

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthenticatedSessionController::class, 'createAdmin'])->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'storeAdmin'])->name('login.store');
    Route::get('/admin/login', [AuthenticatedSessionController::class, 'createAdmin'])->name('admin.login');
    Route::post('/admin/login', [AuthenticatedSessionController::class, 'storeAdmin'])->name('admin.login.store');
});

Route::prefix('admin')->name('admin.')->middleware(['auth', 'panel'])->group(function () {
    Route::get('/', DashboardController::class)->name('dashboard')->middleware('admin');

    // Modul operasional baru: hanya Admin dan Owner.
    Route::middleware('panel:admin,owner')->group(function () {
    Route::get('/pembelian', [PembelianController::class, 'index'])->name('pembelian.index');
    Route::get('/pembelian/create', [PembelianController::class, 'create'])->name('pembelian.create');
    Route::post('/pembelian', [PembelianController::class, 'store'])->name('pembelian.store');
    Route::get('/pembelian/{pembelian}', [PembelianController::class, 'show'])->name('pembelian.show');
    Route::get('/pembelian/{pembelian}/edit', [PembelianController::class, 'edit'])->name('pembelian.edit');
    Route::put('/pembelian/{pembelian}', [PembelianController::class, 'update'])->name('pembelian.update');
    Route::delete('/pembelian/{pembelian}', [PembelianController::class, 'destroy'])->name('pembelian.destroy');
    Route::get('/penjualan', [PenjualanController::class, 'index'])->name('penjualan.index');
    Route::get('/penjualan/create', [PenjualanController::class, 'create'])->name('penjualan.create');
    Route::post('/penjualan', [PenjualanController::class, 'store'])->name('penjualan.store');
    Route::get('/penjualan/{penjualan}', [PenjualanController::class, 'show'])->name('penjualan.show');
    Route::get('/pengaturan-pajak', [PengaturanPajakController::class, 'index'])->name('pengaturan-pajak.index')->middleware('can:manageTaxSettings');
    Route::put('/pengaturan-pajak', [PengaturanPajakController::class, 'update'])->name('pengaturan-pajak.update')->middleware('can:manageTaxSettings');
    Route::get('/laporan/laba-rugi', [LaporanOperasionalController::class, 'labaRugi'])->name('laporan.laba-rugi');
    Route::get('/laporan/arus-kas', [LaporanOperasionalController::class, 'arusKas'])->name('laporan.arus-kas');
    Route::get('/persediaan', [PersediaanController::class, 'index'])->name('persediaan.index');
    Route::get('/persediaan/detail', [PersediaanController::class, 'detail'])->name('persediaan.detail');
    Route::resource('pemasok', PemasokController::class)->except(['show']);
    });

    Route::resource('categories', CategoryController::class)->except(['show'])->middleware('can:manageCatalog');
    Route::resource('products', ProductController::class)->except(['show'])->middleware('can:manageCatalog');
});

Route::get('/dashboard', fn () => redirect()->route('admin.products.index'))
    ->middleware('auth')
    ->name('dashboard');

require __DIR__.'/auth.php';
