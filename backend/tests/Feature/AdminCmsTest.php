<?php

namespace Tests\Feature;

use App\Enums\LeadStatus;
use App\Enums\UserRole;
use App\Filament\Content\RevisionsRelationManager;
use App\Filament\Pages\Settings;
use App\Filament\Resources\Leads\Pages\EditLead;
use App\Filament\Resources\Leads\RelationManagers\NotesRelationManager;
use App\Filament\Resources\Media\Pages\CreateMedia;
use App\Filament\Resources\Menus\Pages\EditMenu;
use App\Filament\Resources\Pages\Pages\CreatePage;
use App\Filament\Resources\Pages\Pages\EditPage;
use App\Jobs\RevalidateFrontend;
use App\Models\Lead;
use App\Models\Media;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Post;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\ContentSeeder;
use Database\Seeders\RolesAndAdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;
use Tests\TestCase;

class AdminCmsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndAdminSeeder::class);
        Bus::fake([RevalidateFrontend::class]);
    }

    private function userWithRole(UserRole $role): User
    {
        $user = User::factory()->create();
        $user->assignRole($role->value);
        $user->saveAppAuthenticationSecret('JBSWY3DPEHPK3PXP');

        return $user;
    }

    public function test_super_admin_can_open_every_admin_screen(): void
    {
        $this->seed(ContentSeeder::class);
        $this->actingAs($this->userWithRole(UserRole::SuperAdmin));
        $page = Page::query()->where('path', '/')->sole();
        $lead = Lead::factory()->create();

        foreach (['pages', 'posts', 'case-studies', 'questions', 'categories', 'tags', 'testimonials', 'media', 'leads', 'forms', 'menus', 'users'] as $resource) {
            $this->get("/swbadmin/{$resource}")->assertOk();
        }
        $this->get("/swbadmin/pages/{$page->id}/edit")->assertOk();
        $this->get('/swbadmin/pages/create')->assertOk();
        $this->get("/swbadmin/leads/{$lead->id}/edit")->assertOk();
        $this->get('/swbadmin/menus/'.Menu::query()->where('location', 'header')->value('id').'/edit')->assertOk();
        $this->get('/swbadmin/settings')->assertOk();
        $this->get('/swbadmin')->assertOk();
    }

    public function test_roles_limit_what_each_user_sees(): void
    {
        $this->actingAs($this->userWithRole(UserRole::Author));
        $this->get('/swbadmin/posts')->assertOk();
        $this->get('/swbadmin/pages')->assertForbidden();
        $this->get('/swbadmin/leads')->assertForbidden();
        $this->get('/swbadmin/settings')->assertForbidden();

        $this->actingAs($this->userWithRole(UserRole::Editor));
        $this->get('/swbadmin/leads')->assertOk();
        $this->get('/swbadmin/settings')->assertOk();
        $this->get('/swbadmin/users')->assertForbidden();
    }

    public function test_saving_an_unchanged_seeded_page_keeps_its_sections_exactly(): void
    {
        $this->seed(ContentSeeder::class);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/cost-calculator/', '/uae/packages/', '/uae/company-setup/', '/uae/e-invoicing/', '/uae/visas/golden/', '/uae/request-a-call/', '/uae/employee-insurance/', '/uae/ecommerce-launch-package/']]);
        $this->actingAs($this->userWithRole(UserRole::Editor));

        foreach (Page::all() as $page) {
            $before = $page->blocks;

            Livewire::test(EditPage::class, ['record' => $page->getRouteKey()])->call('save')->assertHasNoFormErrors();

            $this->assertEquals($this->canonical($before), $this->canonical($page->refresh()->blocks), "Blocks changed on {$page->path}");
        }
    }

    /**
     * Ignores differences that do not change what renders (key order, empty values, int vs numeric string).
     */
    private function canonical(mixed $value): mixed
    {
        if (is_string($value) && str_contains($value, '</')) {
            return preg_replace('/>\s+</', '><', trim($value));
        }
        if (! is_array($value)) {
            return is_numeric($value) && ! is_bool($value) ? (string) $value : $value;
        }
        $value = array_filter(array_map(fn (mixed $v): mixed => $this->canonical($v), $value), fn (mixed $v): bool => $v !== null && $v !== '' && $v !== [] && $v !== false);
        if (! array_is_list($value)) {
            ksort($value);
        }

        return $value;
    }

    public function test_editing_a_page_keeps_a_restorable_revision_and_revalidates_the_front_end(): void
    {
        $this->actingAs($this->userWithRole(UserRole::Editor));
        $page = Page::factory()->create(['path' => '/about-us/', 'title' => 'About']);

        Livewire::test(EditPage::class, ['record' => $page->getRouteKey()])
            ->fillForm(['title' => 'About Silver WebBuzz'])->call('save')->assertHasNoFormErrors();

        $this->assertSame('About Silver WebBuzz', $page->refresh()->title);
        $this->assertSame('About', $page->revisions()->sole()->data['title']);
        Bus::assertDispatched(RevalidateFrontend::class, fn (RevalidateFrontend $job): bool => in_array('page:/about-us/', $job->tags, true));

        Livewire::test(RevisionsRelationManager::class, ['ownerRecord' => $page, 'pageClass' => EditPage::class])
            ->callTableAction('restore', $page->revisions()->sole());

        $this->assertSame('About', $page->refresh()->title);
    }

    public function test_a_new_page_cannot_reuse_a_url_from_any_content_type(): void
    {
        $this->actingAs($this->userWithRole(UserRole::Editor));
        Post::factory()->create(['path' => '/blog/hello/']);

        Livewire::test(CreatePage::class)
            ->fillForm(['title' => 'Hello', 'path' => '/blog/hello', 'kind' => 'page', 'status' => 'draft'])
            ->call('create')
            ->assertHasFormErrors(['path']);

        Livewire::test(CreatePage::class)
            ->fillForm(['title' => 'Contact', 'path' => '/contact-us', 'kind' => 'page', 'status' => 'published'])
            ->call('create')
            ->assertHasNoFormErrors();

        $page = Page::query()->where('path', '/contact-us/')->sole();
        $this->assertNotNull($page->published_at);
        $this->assertNotNull($page->author_id);
    }

    public function test_settings_page_saves_values_for_the_front_end(): void
    {
        $this->seed(ContentSeeder::class);
        $this->actingAs($this->userWithRole(UserRole::Editor));

        Livewire::test(Settings::class)
            ->fillForm(['pricesPublishedOn' => '2027-01-15', 'email' => 'hello@silverwebbuzz.com'])
            ->call('save')
            ->assertHasNoFormErrors();

        $this->assertSame('2027-01-15', Setting::read('pricesPublishedOn'));
        $this->getJson('/api/v1/site')->assertJsonPath('data.settings.email', 'hello@silverwebbuzz.com');
    }

    public function test_saving_the_header_menu_unchanged_keeps_its_items(): void
    {
        $this->seed(ContentSeeder::class);
        $this->actingAs($this->userWithRole(UserRole::Editor));
        $menu = Menu::query()->where('location', 'header')->sole();
        $before = $menu->items;

        Livewire::test(EditMenu::class, ['record' => $menu->getRouteKey()])->call('save')->assertHasNoFormErrors();

        $this->assertEquals($this->canonical($before), $this->canonical($menu->refresh()->items));
    }

    public function test_uploads_get_a_readable_hashed_name_and_their_dimensions(): void
    {
        Storage::fake('public');
        $this->actingAs($this->userWithRole(UserRole::Editor));

        Livewire::test(CreateMedia::class)
            ->fillForm(['alt' => 'Dubai skyline at dusk', 'path' => UploadedFile::fake()->image('IMG_0393.jpg', 1200, 800)])
            ->call('create')
            ->assertHasNoFormErrors();

        $media = Media::sole();
        $this->assertMatchesRegularExpression('#^media/\d{4}/\d{2}/dubai-skyline-at-dusk-[0-9a-f]{6}\.jpg$#', $media->path);
        $this->assertSame([1200, 800], [$media->width, $media->height]);
        Storage::disk('public')->assertExists($media->path);
    }

    public function test_notes_record_who_wrote_them(): void
    {
        $editor = $this->userWithRole(UserRole::Editor);
        $this->actingAs($editor);
        $lead = Lead::factory()->create(['status' => LeadStatus::New]);

        Livewire::test(NotesRelationManager::class, ['ownerRecord' => $lead, 'pageClass' => EditLead::class])
            ->callTableAction('create', data: ['body' => 'Called, sending a proposal.']);

        $this->assertSame($editor->id, $lead->notes()->sole()->user_id);
    }
}
