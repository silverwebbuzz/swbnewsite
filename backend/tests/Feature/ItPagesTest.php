<?php

namespace Tests\Feature;

use App\Enums\PageKind;
use App\Enums\UserRole;
use App\Filament\Resources\Pages\Pages\EditPage;
use App\Jobs\RevalidateFrontend;
use App\Models\Media;
use App\Models\Page;
use App\Models\User;
use App\Support\It\ItPageBuilder;
use Database\Seeders\RolesAndAdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\File;
use Livewire\Livewire;
use Tests\TestCase;

class ItPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Bus::fake([RevalidateFrontend::class]);
    }

    public function test_every_spec_builds_a_complete_page(): void
    {
        $builder = new ItPageBuilder;
        $this->assertNotEmpty($builder->paths());

        foreach ($builder->paths() as $path) {
            $page = $builder->build($path, ['title' => 'Current title', 'seo' => ['description' => 'Kept from the current page']]);
            $types = array_column($page['blocks'], 'type');

            $this->assertSame('hero', $types[0], $path);
            $this->assertSame('ctaBanner', end($types), $path);
            $this->assertContains('faq', $types, $path);
            $this->assertNotEmpty($page['seo']['description'] ?? null, "{$path} has no meta description");
            $this->assertSame(count($types), count(array_unique(array_column($page['blocks'], 'id'))), "{$path} has duplicate block ids");
        }
    }

    public function test_photos_from_the_library_are_placed_and_missing_ones_are_left_out(): void
    {
        $photo = Media::factory()->create(['path' => 'media/2026/12/sector-it-6f6c66.jpg']);
        $directory = storage_path('framework/testing/it-specs');
        File::ensureDirectoryExists($directory);
        File::copy(database_path('seeders/data/it/_defaults.json'), $directory.'/_defaults.json');
        File::put($directory.'/test.json', (string) json_encode([[
            'path' => '/services/test-development/',
            'title' => 'Test development',
            'seo' => ['description' => 'Test'],
            'photos' => ['hero' => 'developer-laptop'],
            'overview' => ['title' => 'Overview.', 'body' => ['Text.'], 'photo' => 'developer-laptop'],
            'offer' => ['title' => 'Offer.', 'items' => [['One', 'Text.'], ['Two', 'Text.']], 'photos' => ['developer-laptop']],
            'sections' => [['anchor' => 'guide', 'title' => 'Guide.', 'body' => ['Text.'], 'photo' => 'burj-khalifa-day']],
            'faq' => [['Question?', 'Answer.']],
        ]]));

        try {
            $blocks = collect((new ItPageBuilder($directory))->build('/services/test-development/')['blocks'])->keyBy('id');
        } finally {
            File::deleteDirectory($directory);
        }

        $this->assertSame($photo->id, $blocks['hero']['data']['background']);
        $this->assertSame($photo->id, $blocks['overview']['data']['image']);
        $this->assertSame($photo->id, $blocks['offer']['data']['items'][0]['image']);
        $this->assertArrayNotHasKey('image', $blocks['offer']['data']['items'][1]);
        $this->assertArrayNotHasKey('image', $blocks['guide']['data']);
    }

    public function test_command_rebuilds_untouched_imported_pages_and_keeps_the_old_content_as_a_revision(): void
    {
        $page = $this->importedPage('/hire-laravel-developers/');

        $this->artisan('cms:it-pages', ['--only' => ['/hire-laravel-developers/']])->assertSuccessful();

        $page->refresh();
        $this->assertSame('it-pages', $page->legacy['source']);
        $this->assertSame('keep-improve', $page->legacy['decision'], 'import details are kept');
        $this->assertContains('pricingCards', array_column($page->blocks, 'type'));
        $this->assertStringContainsString('Imported text', json_encode($page->revisions()->first()->data));

        $this->artisan('cms:it-pages', ['--only' => ['/hire-laravel-developers/']])
            ->expectsOutputToContain('Skipped')
            ->assertSuccessful();
    }

    public function test_command_never_overwrites_a_persons_edits(): void
    {
        $imported = $this->importedPage('/hire-php-developers/');
        $editor = User::factory()->create();
        $this->actingAs($editor);
        $imported->update(['title' => 'Edited by the owner']);
        auth()->logout();

        $this->artisan('cms:it-pages', ['--only' => ['/hire-php-developers/']])->assertSuccessful();
        $this->assertSame('Edited by the owner', $imported->fresh()->title);

        $this->importedPage('/hire-symfony-developers/');
        $this->artisan('cms:it-pages', ['--only' => ['/hire-symfony-developers/']])->assertSuccessful();
        $built = Page::query()->where('path', '/hire-symfony-developers/')->firstOrFail();
        $built->update(['title' => 'Changed after the rebuild']);

        $this->artisan('cms:it-pages', ['--only' => ['/hire-symfony-developers/']])->assertSuccessful();
        $this->assertSame('Changed after the rebuild', $built->fresh()->title);
    }

    public function test_saving_an_unchanged_rebuilt_page_in_the_admin_keeps_its_sections_exactly(): void
    {
        $this->seed(RolesAndAdminSeeder::class);
        $paths = ['/hire-laravel-developers/', '/hire-shopify-developers/', '/hire-dedicated-developers/'];
        foreach ($paths as $path) {
            $this->importedPage($path);
        }
        $this->artisan('cms:it-pages', ['--only' => $paths])->assertSuccessful();

        $editor = User::factory()->create();
        $editor->assignRole(UserRole::Editor->value);
        $editor->saveAppAuthenticationSecret('JBSWY3DPEHPK3PXP');
        $this->actingAs($editor);

        foreach (Page::query()->whereIn('path', $paths)->get() as $page) {
            $before = $page->blocks;

            Livewire::test(EditPage::class, ['record' => $page->getRouteKey()])->call('save')->assertHasNoFormErrors();

            $this->assertEquals($this->canonical($before), $this->canonical($page->refresh()->blocks), "Blocks changed on {$page->path}");
        }
    }

    private function importedPage(string $path): Page
    {
        $page = Page::factory()->create([
            'kind' => PageKind::Hire,
            'path' => $path,
            'blocks' => [['id' => 'body', 'type' => 'richText', 'data' => ['html' => '<p>Imported text</p>']]],
        ]);
        $page->forceFill(['legacy' => ['decision' => 'keep-improve', 'imported_at' => now()->subDay()->toAtomString(), 'checksum' => 'x']])->saveQuietly();

        return $page->refresh();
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
}
