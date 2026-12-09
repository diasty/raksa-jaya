<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Pemasok;
use Inertia\Inertia;
use Illuminate\Http\Request;

class PemasokController extends Controller
{
    // Menampilkan daftar pemasok
    public function index()
    {
        $pemasok = Pemasok::withCount('pembelian')->latest()->paginate(10);

        return Inertia::render('Admin/Pemasok/Index', [
            'pemasok' => $pemasok,
        ]);
    }

    // Menampilkan form tambah pemasok
    public function create()
    {
        return Inertia::render('Admin/Pemasok/Form', [
            'pemasok' => null,
        ]);
    }

    // Menyimpan pemasok baru
    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_pemasok' => 'required|string|max:150',
            'alamat' => 'nullable|string',
            'nomor_telepon' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:100',
        ]);

        Pemasok::create($validated);

        return redirect()
            ->route('admin.pemasok.index')
            ->with('success', 'Data pemasok berhasil ditambahkan.');
    }

    // Menampilkan form edit pemasok
    public function edit(Pemasok $pemasok)
    {
        return Inertia::render('Admin/Pemasok/Form', [
            'pemasok' => $pemasok,
        ]);
    }

    // Memperbarui data pemasok
    public function update(Request $request, Pemasok $pemasok)
    {
        $validated = $request->validate([
            'nama_pemasok' => 'required|string|max:150',
            'alamat' => 'nullable|string',
            'nomor_telepon' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:100',
        ]);

        $pemasok->update($validated);

        return redirect()
            ->route('admin.pemasok.index')
            ->with('success', 'Data pemasok berhasil diperbarui.');
    }

    // Menghapus data pemasok
    public function destroy(Pemasok $pemasok)
    {
        if ($pemasok->pembelian()->exists()) {
            return redirect()
                ->route('admin.pemasok.index')
                ->with('error', 'Pemasok tidak dapat dihapus karena sudah memiliki transaksi pembelian.');
        }

        $pemasok->delete();

        return redirect()
            ->route('admin.pemasok.index')
            ->with('success', 'Data pemasok berhasil dihapus.');
    }
}
