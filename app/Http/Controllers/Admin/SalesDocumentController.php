<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SalesAttachment;
use App\Models\SalesPayment;
use App\Models\SalesTransaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SalesDocumentController extends Controller
{
    public function store(Request $request, SalesTransaction $salesTransaction): RedirectResponse
    {
        abort_unless($request->user()?->can('uploadAttachment', $salesTransaction), 403);
        $data = $request->validate([
            'category' => ['required', 'in:invoice,receipt,transfer_proof,po_spk,bast,tax_document,ekatalog_proof,other'],
            'payment_id' => ['nullable', 'integer', 'exists:sales_payments,id'],
            'document' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
        ]);
        if (! empty($data['payment_id'])) {
            abort_unless(
                SalesPayment::query()
                    ->whereKey($data['payment_id'])
                    ->where('sales_transaction_id', $salesTransaction->id)
                    ->exists(),
                404,
            );
        }

        $file = $request->file('document');
        $originalName = basename(str_replace('\\', '/', $file->getClientOriginalName()));
        $originalName = preg_replace('/[\x00-\x1F\x7F]/u', '', $originalName) ?: 'dokumen';
        $path = $file->store((string) $salesTransaction->id, 'sales-private');
        $attachment = $salesTransaction->attachments()->create([
            'sales_payment_id' => $data['payment_id'] ?? null,
            'category' => $data['category'],
            'original_name' => mb_substr($originalName, 0, 255),
            'disk' => 'sales-private',
            'path' => $path,
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'size' => $file->getSize(),
            'uploaded_by' => $request->user()->id,
        ]);
        $salesTransaction->auditEvents()->create([
            'actor_id' => $request->user()->id,
            'action' => 'document_uploaded',
            'after_data' => [
                'attachment_id' => $attachment->id,
                'category' => $attachment->category,
                'original_name' => $attachment->original_name,
            ],
        ]);

        return back()->with('success', 'Dokumen tersimpan secara privat.');
    }

    public function download(SalesTransaction $salesTransaction, SalesAttachment $attachment): StreamedResponse
    {
        abort_unless(auth()->user()?->can('downloadAttachment', $salesTransaction), 403);
        abort_unless($attachment->sales_transaction_id === $salesTransaction->id, 404);
        abort_unless(Storage::disk($attachment->disk)->exists($attachment->path), 404, 'Dokumen tidak ditemukan.');

        return Storage::disk($attachment->disk)->download($attachment->path, $attachment->original_name, [
            'Content-Type' => $attachment->mime_type,
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
