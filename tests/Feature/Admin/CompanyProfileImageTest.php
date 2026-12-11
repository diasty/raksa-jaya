<?php

namespace Tests\Feature\Admin;

use App\Models\CompanyProfileSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CompanyProfileImageTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_can_replace_and_remove_the_public_company_profile_image(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());

        $this->get(route('admin.company-profile.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/CompanyProfile/Image')
                ->where('hasCustomImage', false));

        $this->put(route('admin.company-profile.image.update'), [
            'image' => UploadedFile::fake()->image('kantor-baru.jpg'),
        ])->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.company-profile.edit'));

        $setting = CompanyProfileSetting::query()->findOrFail(1);
        $uploadedPath = $setting->image_path;
        Storage::disk('public')->assertExists($uploadedPath);

        $this->get(route('company.profile'))
            ->assertInertia(fn ($page) => $page
                ->component('Public/CompanyProfile')
                ->where('imageUrl', Storage::disk('public')->url($uploadedPath)));

        $this->delete(route('admin.company-profile.image.destroy'))
            ->assertRedirect(route('admin.company-profile.edit'));

        $this->assertNull($setting->fresh()->image_path);
        Storage::disk('public')->assertMissing($uploadedPath);

        $this->get(route('company.profile'))
            ->assertInertia(fn ($page) => $page
                ->where('imageUrl', asset('images/raksa-jaya-office.png')));
    }

    public function test_invalid_image_does_not_replace_the_current_company_profile_image(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());
        $setting = CompanyProfileSetting::query()->create([
            'image_path' => 'company-profile/current.jpg',
        ]);
        Storage::disk('public')->put($setting->image_path, 'existing image');

        $this->put(route('admin.company-profile.image.update'), [
            'image' => UploadedFile::fake()->create('document.txt', 10, 'text/plain'),
        ])->assertSessionHasErrors('image');

        $this->assertSame('company-profile/current.jpg', $setting->fresh()->image_path);
        Storage::disk('public')->assertExists($setting->image_path);
    }

    public function test_only_admins_can_manage_the_company_profile_image(): void
    {
        $this->actingAs(User::factory()->viewer()->create());

        $this->get(route('admin.company-profile.edit'))->assertForbidden();
    }
}
