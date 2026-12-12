<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CreateAdminCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_an_active_admin_with_the_chosen_role(): void
    {
        $this->artisan('cms:create-admin', ['email' => 'Owner@Example.com', '--role' => 'editor'])
            ->expectsOutputToContain('One-time password')
            ->assertSuccessful();

        $user = User::query()->where('email', 'owner@example.com')->firstOrFail();
        $this->assertTrue($user->hasRole(UserRole::Editor->value));
        $this->assertTrue($user->is_active);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_it_refuses_bad_input_and_existing_accounts(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);

        $this->artisan('cms:create-admin', ['email' => 'not-an-email'])->assertFailed();
        $this->artisan('cms:create-admin', ['email' => 'new@example.com', '--role' => 'sales'])->assertFailed();
        $this->artisan('cms:create-admin', ['email' => 'taken@example.com'])->assertFailed();
        $this->assertDatabaseMissing('users', ['email' => 'new@example.com']);
    }
}
