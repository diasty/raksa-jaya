<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('transaction_number', 40)->unique()->nullable();
            $table->date('order_date');
            $table->date('invoice_date')->nullable();
            $table->string('channel', 20);
            $table->string('customer_name');
            $table->string('customer_type', 30);
            $table->string('customer_contact')->nullable();
            $table->text('customer_address')->nullable();
            $table->string('document_number')->nullable();
            $table->string('external_order_number')->nullable();
            $table->string('external_reference_url', 2048)->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('entered_by')->constrained('users')->restrictOnDelete();
            $table->char('currency', 3)->default('IDR');
            $table->unsignedSmallInteger('payment_term_days')->default(0);
            $table->date('due_date')->nullable();
            $table->string('status', 30)->default('draft');
            $table->string('fulfillment_status', 30)->default('pending');
            $table->unsignedBigInteger('subtotal')->default(0);
            $table->unsignedBigInteger('line_discount_total')->default(0);
            $table->unsignedBigInteger('discount_total')->default(0);
            $table->unsignedBigInteger('extra_charge_total')->default(0);
            $table->unsignedBigInteger('tax_total')->default(0);
            $table->unsignedBigInteger('grand_total')->default(0);
            $table->unsignedBigInteger('cost_total')->default(0);
            $table->boolean('cost_complete')->default(false);
            $table->text('void_reason')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamps();

            $table->index(['order_date', 'status']);
            $table->index(['channel', 'status']);
            $table->index('customer_name');
            $table->unique(['channel', 'external_order_number']);
        });

        Schema::create('sales_transaction_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_transaction_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('sku')->nullable();
            $table->string('product_name');
            $table->string('brand')->nullable();
            $table->string('model')->nullable();
            $table->decimal('quantity', 12, 3);
            $table->string('unit', 40);
            $table->unsignedBigInteger('unit_price');
            $table->unsignedBigInteger('line_subtotal');
            $table->unsignedBigInteger('line_discount')->default(0);
            $table->unsignedBigInteger('transaction_discount_allocated')->default(0);
            $table->unsignedBigInteger('extra_charge_allocated')->default(0);
            $table->unsignedBigInteger('taxable_base')->default(0);
            $table->unsignedBigInteger('tax_allocated')->default(0);
            $table->unsignedBigInteger('line_total')->default(0);
            $table->unsignedBigInteger('cost_unit_price')->nullable();
            $table->timestamps();

            $table->index(['sales_transaction_id', 'product_id']);
        });

        Schema::create('sales_tax_components', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_transaction_id')->constrained()->cascadeOnDelete();
            $table->string('name', 100);
            $table->unsignedInteger('rate_basis_points')->nullable();
            $table->unsignedBigInteger('tax_base');
            $table->unsignedBigInteger('amount');
            $table->timestamps();
        });

        Schema::create('sales_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_transaction_id')->constrained()->cascadeOnDelete();
            $table->string('payment_number', 40)->unique()->nullable();
            $table->uuid('idempotency_key')->unique();
            $table->date('payment_date');
            $table->unsignedBigInteger('amount');
            $table->string('method', 30);
            $table->string('reference_number')->nullable();
            $table->string('cash_account')->nullable();
            $table->boolean('is_verified')->default(false);
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['sales_transaction_id', 'reference_number']);
            $table->index(['sales_transaction_id', 'is_verified']);
        });

        Schema::create('sales_credit_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_transaction_id')->constrained()->cascadeOnDelete();
            $table->string('credit_number', 40)->unique()->nullable();
            $table->uuid('idempotency_key')->unique();
            $table->string('type', 30);
            $table->date('credit_date');
            $table->unsignedBigInteger('amount');
            $table->text('reason');
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('sales_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_transaction_id')->constrained()->cascadeOnDelete();
            $table->foreignId('sales_payment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('category', 40);
            $table->string('original_name', 255);
            $table->string('disk', 40)->default('sales-private');
            $table->string('path');
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('size');
            $table->foreignId('uploaded_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('sales_audit_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_transaction_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 50);
            $table->json('before_data')->nullable();
            $table->json('after_data')->nullable();
            $table->text('reason')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['sales_transaction_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales_audit_events');
        Schema::dropIfExists('sales_attachments');
        Schema::dropIfExists('sales_credit_notes');
        Schema::dropIfExists('sales_payments');
        Schema::dropIfExists('sales_tax_components');
        Schema::dropIfExists('sales_transaction_items');
        Schema::dropIfExists('sales_transactions');
    }
};
