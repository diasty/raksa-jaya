<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Drop children before their referenced tables based on the live foreign keys.
        Schema::dropIfExists('tax_transactions');
        Schema::dropIfExists('sales_attachments');
        Schema::dropIfExists('sales_audit_events');
        Schema::dropIfExists('sales_credit_notes');
        Schema::dropIfExists('sales_tax_components');
        Schema::dropIfExists('sales_transaction_items');
        Schema::dropIfExists('sales_payments');
        Schema::dropIfExists('finance_expenses');
        Schema::dropIfExists('finance_journal_entries');
        Schema::dropIfExists('tax_rules');
        Schema::dropIfExists('tax_configs');
        Schema::dropIfExists('finance_accounts');
        Schema::dropIfExists('sales_transactions');
        Schema::dropIfExists('finance_audit_events');
    }

    public function down(): void
    {
        throw new \LogicException(
            'Rollback otomatis dinonaktifkan: skema tabel lama tidak dapat dipulihkan tanpa risiko kehilangan atau salah memulihkan data.',
        );
    }
};
