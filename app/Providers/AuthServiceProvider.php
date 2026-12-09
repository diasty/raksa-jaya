<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Gate;

class AuthServiceProvider extends ServiceProvider
{
    /**
     * Register any authentication / authorization services.
     */
    public function boot(): void
    {
        Gate::define('manageCatalog', fn (User $user): bool => $user->isAdmin() || $user->isOwner());
        Gate::define('manageUsers', fn (User $user): bool => $user->isAdmin());
        Gate::define('manageTaxSettings', fn (User $user): bool => $user->isOwner());
    }
}
