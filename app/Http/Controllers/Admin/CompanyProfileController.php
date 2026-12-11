<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CompanyProfileSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use League\Flysystem\FilesystemException;
use Throwable;

class CompanyProfileController extends Controller
{
    public function edit(): Response
    {
        $setting = CompanyProfileSetting::query()->find(1);

        return Inertia::render('Admin/CompanyProfile/Image', [
            'imageUrl' => $setting?->image_path
                ? Storage::disk('public')->url($setting->image_path)
                : asset('images/raksa-jaya-office.png'),
            'hasCustomImage' => (bool) $setting?->image_path,
        ]);
    }

    public function updateImage(Request $request): RedirectResponse
    {
        $file = $request->validate([
            'image' => ['required', 'image', 'max:5120'],
        ])['image'];

        $temporaryPath = $file->getPathname();
        if (! $file->isValid() || $temporaryPath === '' || ! is_file($temporaryPath) || ! is_readable($temporaryPath)) {
            throw ValidationException::withMessages([
                'image' => 'Gambar gagal diunggah. Silakan pilih ulang file.',
            ]);
        }

        try {
            $newImagePath = $file->store('company-profile', 'public');
        } catch (FilesystemException|\ErrorException|\InvalidArgumentException|\TypeError|\ValueError) {
            throw ValidationException::withMessages([
                'image' => 'Gambar gagal disimpan. Silakan coba unggah kembali.',
            ]);
        }

        if (! is_string($newImagePath) || $newImagePath === '') {
            throw ValidationException::withMessages([
                'image' => 'Gambar gagal disimpan. Silakan coba unggah kembali.',
            ]);
        }

        $oldImagePath = CompanyProfileSetting::query()->find(1)?->image_path;

        try {
            DB::transaction(function () use ($newImagePath): void {
                $setting = CompanyProfileSetting::query()->find(1) ?? new CompanyProfileSetting;
                $setting->id = 1;
                $setting->image_path = $newImagePath;
                $setting->saveOrFail();
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($newImagePath);
            throw $exception;
        }

        if ($oldImagePath) {
            Storage::disk('public')->delete($oldImagePath);
        }

        return redirect()->route('admin.company-profile.edit')->with('success', 'Foto profil perusahaan berhasil diperbarui.');
    }

    public function removeImage(): RedirectResponse
    {
        $setting = CompanyProfileSetting::query()->find(1);
        $oldImagePath = $setting?->image_path;

        if ($setting && $oldImagePath) {
            DB::transaction(function () use ($setting): void {
                $setting->image_path = null;
                $setting->saveOrFail();
            });

            Storage::disk('public')->delete($oldImagePath);
        }

        return redirect()->route('admin.company-profile.edit')->with('success', 'Foto profil kembali menggunakan gambar bawaan.');
    }
}
