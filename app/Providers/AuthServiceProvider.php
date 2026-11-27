<?php

namespace App\Providers;

use App\Models\SalesTransaction;
use App\Models\User;
use App\Policies\FinancePolicy;
use App\Policies\SalesTransactionPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Gate;

class AuthServiceProvider extends ServiceProvider
{
    /**
     * The model to policy mappings for the application.
     *
     * @var array<class-string, class-string>
     */
    protected $policies = [
        SalesTransaction::class => SalesTransactionPolicy::class,
    ];

    /**
     * Register any authentication / authorization services.
     */
    public function boot(): void
    {
        Gate::define('manageCatalog', fn (User $user): bool => $user->isAdmin());
        Gate::define('manageUsers', fn (User $user): bool => $user->isAdmin());
        Gate::define('viewFinance', fn (User $user): bool => (new FinancePolicy)->view($user));
        Gate::define('manageFinance', fn (User $user): bool => (new FinancePolicy)->manage($user));
        Gate::define('configureTax', fn (User $user): bool => (new FinancePolicy)->configureTax($user));
        Gate::define('viewTaxDetails', fn (User $user): bool => (new FinancePolicy)->viewTaxDetails($user));
        Gate::define('viewExpenses', fn (User $user): bool => (new FinancePolicy)->viewExpenses($user));
        Gate::define('verifyTax', fn (User $user): bool => (new FinancePolicy)->verifyTax($user));
        Gate::define('exportFinance', fn (User $user): bool => (new FinancePolicy)->export($user));
        Gate::define('viewReport', fn (User $user): bool => (new SalesTransactionPolicy)->viewReport($user));
        Gate::define('exportReport', fn (User $user): bool => (new SalesTransactionPolicy)->exportReport($user));
    }
}
