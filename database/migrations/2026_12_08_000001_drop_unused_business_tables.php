<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('tax_transactions');
        Schema::dropIfExists('finance_audit_events');
        Schema::dropIfExists('finance_journal_entries');
        Schema::dropIfExists('finance_expenses');
        Schema::dropIfExists('tax_rules');
        Schema::dropIfExists('tax_configs');
        Schema::dropIfExists('finance_accounts');

        Schema::dropIfExists('sales_audit_events');
        Schema::dropIfExists('sales_attachments');
        Schema::dropIfExists('sales_credit_notes');
        Schema::dropIfExists('sales_payments');
        Schema::dropIfExists('sales_tax_components');
        Schema::dropIfExists('sales_transaction_items');
        Schema::dropIfExists('sales_transactions');
    }

    public function down(): void
    {
        (require database_path('migrations/2026_11_27_000001_create_sales_transaction_tables.php'))->up();
        (require database_path('migrations/2026_11_27_000002_create_finance_tax_tables.php'))->up();
    }
};
