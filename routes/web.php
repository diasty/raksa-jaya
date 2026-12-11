<?php

use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\CompanyProfileController as AdminCompanyProfileController;
use App\Http\Controllers\Admin\ProductController;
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
    Route::get('/', fn () => redirect()->route('admin.products.index'))->name('dashboard');
    Route::get('company-profile', [AdminCompanyProfileController::class, 'edit'])
        ->middleware('can:manageCatalog')
        ->name('company-profile.edit');
    Route::put('company-profile/image', [AdminCompanyProfileController::class, 'updateImage'])
        ->middleware('can:manageCatalog')
        ->name('company-profile.image.update');
    Route::delete('company-profile/image', [AdminCompanyProfileController::class, 'removeImage'])
        ->middleware('can:manageCatalog')
        ->name('company-profile.image.destroy');
    Route::resource('categories', CategoryController::class)->except(['show'])->middleware('can:manageCatalog');
    Route::resource('products', ProductController::class)->except(['show'])->middleware('can:manageCatalog');
});

Route::get('/dashboard', fn () => redirect()->route('admin.products.index'))
    ->middleware('auth')
    ->name('dashboard');

require __DIR__.'/auth.php';
