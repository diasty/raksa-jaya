<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_pages_render_the_company_shell(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Public/Home'));

        $this->get(route('company.profile'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Public/CompanyProfile'));

        $this->get(route('catalog.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Public/Catalog'));

        $this->get(route('contact'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Public/Contact'));
    }
}
