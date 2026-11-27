<?php

namespace App\Policies;

use App\Models\SalesTransaction;
use App\Models\User;

class SalesTransactionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAdminPanelRole();
    }

    public function view(User $user, SalesTransaction $transaction): bool
    {
        return $user->hasAdminPanelRole();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin() || $user->isSales();
    }

    public function update(User $user, SalesTransaction $transaction): bool
    {
        return ($user->isAdmin() || $user->isSales()) && $transaction->status === 'draft';
    }

    public function confirm(User $user, SalesTransaction $transaction): bool
    {
        return ($user->isAdmin() || $user->isSales()) && $transaction->status === 'draft';
    }

    public function cancel(User $user, SalesTransaction $transaction): bool
    {
        return ($user->isAdmin() || $user->isSales())
            && in_array($transaction->status, ['draft', 'confirmed'], true);
    }

    public function manageFulfillment(User $user, SalesTransaction $transaction): bool
    {
        return ($user->isAdmin() || $user->isSales())
            && in_array($transaction->status, ['confirmed', 'partially_paid', 'paid'], true);
    }

    public function recordPayment(User $user, SalesTransaction $transaction): bool
    {
        return ($user->isAdmin() || $user->isFinance())
            && in_array($transaction->status, ['confirmed', 'partially_paid', 'paid'], true);
    }

    public function verifyPayment(User $user, SalesTransaction $transaction): bool
    {
        return ($user->isAdmin() || $user->isFinance())
            && in_array($transaction->status, ['confirmed', 'partially_paid', 'paid'], true);
    }

    public function credit(User $user, SalesTransaction $transaction): bool
    {
        return ($user->isAdmin() || $user->isFinance())
            && in_array($transaction->status, ['confirmed', 'partially_paid', 'paid'], true);
    }

    public function uploadAttachment(User $user, SalesTransaction $transaction): bool
    {
        return $user->isAdmin() || $user->isSales() || $user->isFinance();
    }

    public function downloadAttachment(User $user, SalesTransaction $transaction): bool
    {
        return $user->isAdmin() || $user->isSales() || $user->isFinance();
    }

    public function viewReport(User $user): bool
    {
        return $user->hasAdminPanelRole();
    }

    public function exportReport(User $user): bool
    {
        return $user->isAdmin() || $user->isFinance() || $user->isViewer();
    }
}
