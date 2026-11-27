<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('finance_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 150);
            $table->string('type', 30);
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();
            $table->index(['type', 'is_active']);
        });

        Schema::create('finance_expenses', function (Blueprint $table) {
            $table->id();
            $table->uuid('idempotency_key')->unique();
            $table->date('transaction_date');
            $table->string('vendor_name');
            $table->string('document_number')->nullable();
            $table->foreignId('account_id')->constrained('finance_accounts')->restrictOnDelete();
            $table->string('expense_type', 30);
            $table->text('description')->nullable();
            $table->decimal('amount', 20, 6);
            $table->string('payment_method', 30);
            $table->string('payment_reference')->nullable();
            $table->string('link_type', 30)->nullable();
            $table->unsignedBigInteger('sales_transaction_id')->nullable();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('document_path')->nullable();
            $table->string('document_name')->nullable();
            $table->string('status', 30)->default('draft');
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->index(['transaction_date', 'status']);
            $table->index(['expense_type', 'account_id']);
        });

        Schema::create('finance_journal_entries', function (Blueprint $table) {
            $table->id();
            $table->date('entry_date');
            $table->string('reference_type', 50);
            $table->unsignedBigInteger('reference_id');
            $table->foreignId('account_id')->constrained('finance_accounts')->restrictOnDelete();
            $table->decimal('debit', 20, 6)->default(0);
            $table->decimal('credit', 20, 6)->default(0);
            $table->text('description')->nullable();
            $table->boolean('is_verified')->default(false);
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['entry_date', 'reference_type', 'reference_id'], 'fin_journal_ref_idx');
            $table->index(['account_id', 'is_verified']);
        });

        Schema::create('tax_configs', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_pkp')->default(false);
            $table->string('pph_regime', 50)->default('not_verified');
            $table->string('entity_name');
            $table->string('npwp', 30)->nullable();
            $table->text('transaction_object_policy')->nullable();
            $table->text('withholding_identity')->nullable();
            $table->text('notes')->nullable();
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->string('status', 30)->default('draft');
            $table->foreignId('set_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->text('source_reference')->nullable();
            $table->timestamps();
            $table->index(['effective_from', 'effective_to', 'status']);
        });

        Schema::create('tax_rules', function (Blueprint $table) {
            $table->id();
            $table->string('tax_type', 30);
            $table->string('name', 150);
            $table->string('dpp_method', 40);
            $table->decimal('nominal_rate', 12, 6)->nullable();
            $table->string('channel', 30)->default('all');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_automatic')->default(false);
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->text('source_reference')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('set_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['tax_type', 'channel', 'is_active', 'effective_from']);
        });

        Schema::create('tax_transactions', function (Blueprint $table) {
            $table->id();
            $table->uuid('idempotency_key')->unique();
            $table->date('tax_date');
            $table->string('tax_type', 30);
            $table->string('tax_role', 30);
            $table->string('channel', 30)->default('manual');
            $table->decimal('dpp', 20, 6)->default(0);
            $table->decimal('rate', 12, 6)->default(0);
            $table->decimal('amount', 20, 6);
            $table->string('document_number')->nullable();
            $table->string('proof_number')->nullable();
            $table->string('counterparty')->nullable();
            $table->string('withholding_status', 30)->nullable();
            $table->foreignId('sales_transaction_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('expense_id')->nullable()->constrained('finance_expenses')->nullOnDelete();
            $table->foreignId('tax_rule_id')->nullable()->constrained('tax_rules')->nullOnDelete();
            $table->string('status', 30)->default('pending');
            $table->text('reconciliation_note')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->index(['tax_date', 'tax_type', 'status']);
            $table->index(['channel', 'tax_role']);
        });

        Schema::create('finance_audit_events', function (Blueprint $table) {
            $table->id();
            $table->string('subject_type', 100);
            $table->unsignedBigInteger('subject_id');
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 50);
            $table->json('before_data')->nullable();
            $table->json('after_data')->nullable();
            $table->text('reason')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['subject_type', 'subject_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('finance_audit_events');
        Schema::dropIfExists('tax_transactions');
        Schema::dropIfExists('tax_rules');
        Schema::dropIfExists('tax_configs');
        Schema::dropIfExists('finance_journal_entries');
        Schema::dropIfExists('finance_expenses');
        Schema::dropIfExists('finance_accounts');
    }
};
