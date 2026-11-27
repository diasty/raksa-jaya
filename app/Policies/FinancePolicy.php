<?php

namespace App\Policies;

use App\Models\User;

class FinancePolicy
{
    public function view(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance() || $user->isViewer();
    }

    public function manage(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance();
    }

    public function configureTax(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance();
    }

    public function viewTaxDetails(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance();
    }

    public function viewExpenses(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance();
    }

    public function verifyTax(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance();
    }

    public function export(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance() || $user->isViewer();
    }
}
