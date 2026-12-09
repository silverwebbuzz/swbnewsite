<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Database\Seeders\RolesAndAdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndAdminSeeder::class);
    }

    public function test_admin_login_page_is_served_at_swbadmin(): void
    {
        $this->get('/swbadmin/login')->assertOk();
    }

    public function test_guest_is_redirected_to_admin_login(): void
    {
        $this->get('/swbadmin')->assertRedirect('/swbadmin/login');
    }

    public function test_user_without_a_cms_role_is_forbidden(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get('/swbadmin')->assertForbidden();
    }

    public function test_deactivated_editor_is_forbidden(): void
    {
        $user = User::factory()->create(['is_active' => false]);
        $user->assignRole(UserRole::Editor->value);

        $this->actingAs($user)->get('/swbadmin')->assertForbidden();
    }

    public function test_super_admin_without_2fa_must_set_it_up_first(): void
    {
        config(['cms.admin_require_mfa' => true]);
        $user = User::factory()->create();
        $user->assignRole(UserRole::SuperAdmin->value);

        $this->actingAs($user)->get('/swbadmin')->assertRedirectContains('/swbadmin/multi-factor-authentication/set-up');
    }

    public function test_every_cms_role_can_reach_the_panel_once_2fa_is_configured(): void
    {
        foreach (UserRole::cases() as $role) {
            $user = User::factory()->create();
            $user->assignRole($role->value);
            $user->saveAppAuthenticationSecret('JBSWY3DPEHPK3PXP');

            $this->actingAs($user)->get('/swbadmin')->assertOk();
        }
    }

    public function test_api_guest_gets_json_401_not_a_redirect(): void
    {
        $this->get('/api/user')->assertUnauthorized()->assertJson(['message' => 'Unauthenticated.']);
    }

    public function test_seeder_is_idempotent(): void
    {
        $this->seed(RolesAndAdminSeeder::class);

        $this->assertSame(1, User::role(UserRole::SuperAdmin->value)->count());
    }
}
