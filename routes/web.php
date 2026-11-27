<?php

use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FinanceController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\SalesDocumentController;
use App\Http\Controllers\Admin\SalesExportController;
use App\Http\Controllers\Admin\SalesPrintController;
use App\Http\Controllers\Admin\SalesTransactionController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Public\CatalogController;
use App\Http\Controllers\Public\CatalogProductController;
use Illuminate\Support\Facades\Route;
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
    return Inertia::render('Public/CompanyProfile');
})->name('company.profile');

Route::get('/katalog', CatalogController::class)->name('catalog.index');
Route::get('/katalog/{slug}', [CatalogProductController::class, 'show'])->name('catalog.show');

Route::get('/kontak', function () {
    return Inertia::render('Public/Contact');
})->name('contact');

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('guest')->group(function () {
    Route::get('/admin/login', [AuthenticatedSessionController::class, 'createAdmin'])->name('admin.login');
    Route::post('/admin/login', [AuthenticatedSessionController::class, 'storeAdmin'])->name('admin.login.store');
});

Route::prefix('admin')->name('admin.')->middleware(['auth', 'panel'])->group(function () {
    Route::get('/', DashboardController::class)->name('dashboard')->middleware('admin');
    Route::get('/sales/export', [SalesExportController::class, 'export'])->name('sales.export');
    Route::get('/sales/report/print', [SalesPrintController::class, 'report'])->name('sales.report');
    Route::get('/sales/payments', [SalesTransactionController::class, 'payments'])->name('sales.payments')->middleware('can:manageFinance');
    Route::get('/finance', [FinanceController::class, 'dashboard'])->name('finance.dashboard')->middleware('can:viewFinance');
    Route::get('/finance/expenses', [FinanceController::class, 'expenses'])->name('finance.expenses')->middleware('can:viewExpenses');
    Route::post('/finance/expenses', [FinanceController::class, 'storeExpense'])->name('finance.expenses.store')->middleware('can:manageFinance');
    Route::post('/finance/expenses/{expense}/verify', [FinanceController::class, 'verifyExpense'])->name('finance.expenses.verify')->middleware('can:manageFinance');
    Route::get('/finance/tax', [FinanceController::class, 'tax'])->name('finance.tax')->middleware('can:viewTaxDetails');
    Route::get('/finance/tax/{section}', [FinanceController::class, 'tax'])->whereIn('section', ['settings', 'vat', 'pph', 'withholding', 'reconciliation'])->name('finance.tax.section')->middleware('can:viewTaxDetails');
    Route::get('/finance/cogs', [FinanceController::class, 'cogs'])->name('finance.cogs')->middleware('can:viewExpenses');
    Route::get('/finance/profit', [FinanceController::class, 'dashboard'])->defaults('section', 'profit')->name('finance.profit')->middleware('can:viewFinance');
    Route::get('/finance/cash', [FinanceController::class, 'dashboard'])->defaults('section', 'cash')->name('finance.cash')->middleware('can:viewFinance');
    Route::get('/finance/period', [FinanceController::class, 'dashboard'])->defaults('section', 'period')->name('finance.period')->middleware('can:viewFinance');
    Route::post('/finance/tax/config', [FinanceController::class, 'storeTaxConfig'])->name('finance.tax.config')->middleware('can:configureTax');
    Route::post('/finance/tax/config/{config}/verify', [FinanceController::class, 'verifyTaxConfig'])->name('finance.tax.config.verify')->middleware('can:verifyTax');
    Route::post('/finance/tax/rules', [FinanceController::class, 'storeTaxRule'])->name('finance.tax.rule')->middleware('can:configureTax');
    Route::post('/finance/tax/transactions', [FinanceController::class, 'storeTaxTransaction'])->name('finance.tax.transaction')->middleware('can:manageFinance');
    Route::post('/finance/tax/transactions/{tax}/verify', [FinanceController::class, 'verifyTaxTransaction'])->name('finance.tax.transaction.verify')->middleware('can:verifyTax');
    Route::get('/finance/export', [FinanceController::class, 'export'])->name('finance.export')->middleware('can:exportFinance');
    Route::get('/finance/report/print', [FinanceController::class, 'print'])->name('finance.report')->middleware('can:viewFinance');
    Route::get('/sales/{salesTransaction}/receipt', [SalesPrintController::class, 'receipt'])->name('sales.receipt')->middleware('can:viewReport');
    Route::get('/sales/{salesTransaction}/print', [SalesPrintController::class, 'invoice'])->name('sales.print')->middleware('can:viewReport');
    Route::post('/sales/{salesTransaction}/attachments', [SalesDocumentController::class, 'store'])->name('sales.attachments.store');
    Route::get('/sales/{salesTransaction}/attachments/{attachment}', [SalesDocumentController::class, 'download'])->name('sales.attachments.download');
    Route::post('/sales/{salesTransaction}/payments/{payment}/verify', [SalesTransactionController::class, 'verifyPayment'])->name('sales.payments.verify');
    Route::post('/sales/{salesTransaction}/payments', [SalesTransactionController::class, 'payment'])->name('sales.payments.store');
    Route::post('/sales/{salesTransaction}/credits', [SalesTransactionController::class, 'credit'])->name('sales.credits.store');
    Route::post('/sales/{salesTransaction}/confirm', [SalesTransactionController::class, 'confirm'])->name('sales.confirm');
    Route::post('/sales/{salesTransaction}/cancel', [SalesTransactionController::class, 'cancel'])->name('sales.cancel');
    Route::patch('/sales/{salesTransaction}/fulfillment', [SalesTransactionController::class, 'fulfillment'])->name('sales.fulfillment');
    Route::resource('sales', SalesTransactionController::class)
        ->parameters(['sales' => 'salesTransaction'])
        ->except(['destroy']);
    Route::resource('categories', CategoryController::class)->except(['show'])->middleware('can:manageCatalog');
    Route::resource('products', ProductController::class)->except(['show'])->middleware('can:manageCatalog');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
