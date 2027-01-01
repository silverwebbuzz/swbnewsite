<?php

namespace App\Console\Commands;

use App\Enums\ContentStatus;
use App\Models\Author;
use App\Models\Category;
use App\Models\Post;
use App\Support\BlogContent;
use App\Support\Paths;
use App\Support\PhotoLibrary;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use RuntimeException;

/**
 * Adds the blog posts in database/seeders/data/blog (posts.json plus one HTML file per post) as
 * drafts, with their categories and photos. Existing posts and categories are never changed.
 */
#[Signature('cms:blog-posts
    {--only=* : Limit to these slugs}
    {--publish : Also publish the listed posts that are still drafts}')]
#[Description('Add the blog posts stored in database/seeders/data/blog as drafts')]
class ImportBlogPosts extends Command
{
    public function handle(PhotoLibrary $photos, BlogContent $content): int
    {
        $data = json_decode((string) file_get_contents(BlogContent::path('posts.json')), true, flags: JSON_THROW_ON_ERROR);
        $only = $this->option('only');
        $categories = [];

        foreach ($data['categories'] as $category) {
            if (! Category::query()->where('path', $category['path'])->exists() && Paths::isTaken($category['path'])) {
                throw new RuntimeException("{$category['path']} is used by another record.");
            }
            Category::query()->firstOrCreate(['scope' => 'post', 'slug' => $category['slug']], $category);
        }

        foreach ($data['posts'] as $spec) {
            if ($only && ! in_array($spec['slug'], $only, true)) {
                continue;
            }

            $path = "/blog/{$spec['slug']}/";
            $post = Post::query()->where('path', $path)->first();

            if (! $post) {
                if (Paths::isTaken($path)) {
                    throw new RuntimeException("{$path} is used by another record.");
                }
                $post = $this->create($path, $spec, $photos, $content);
                $this->line("  created: {$path}");
            } else {
                $this->line("  already there: {$path}");
            }

            if ($this->option('publish') && $post->status === ContentStatus::Draft) {
                $post->update(['status' => ContentStatus::Published, 'published_at' => now()]);
                $this->line("  published: {$path}");
            }
        }

        return self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $spec
     */
    private function create(string $path, array $spec, PhotoLibrary $photos, BlogContent $content): Post
    {
        $html = $content->html($spec['slug'].'.html');
        foreach ($content->missing as $key) {
            $this->components->warn("Photo \"{$key}\" is not in the media library: run cms:photos first.");
        }
        $categoryIds = array_map(
            fn (string $slug): int => Category::query()->where('scope', 'post')->where('slug', $slug)->firstOrFail()->id,
            $spec['categories'],
        );

        $post = Post::query()->create([
            'path' => $path,
            'title' => $spec['title'],
            'excerpt' => $spec['excerpt'],
            'seo' => $spec['seo'],
            'status' => ContentStatus::Draft,
            'published_at' => now(),
            'show_in_sitemap' => true,
            'featured_media_id' => $photos->id($spec['photo']),
            'author_profile_id' => Author::query()->orderBy('id')->value('id'),
            'reading_minutes' => BlogContent::readingMinutes($html),
            'blocks' => [
                ['id' => 'body', 'type' => 'richText', 'data' => ['html' => $html], 'settings' => []],
                ['id' => 'faq', 'type' => 'faq', 'data' => [
                    'title' => 'Common questions',
                    'items' => array_map(fn (array $item): array => ['question' => $item[0], 'answer' => $item[1]], $spec['faq']),
                ], 'settings' => ['anchor' => 'faq']],
            ],
        ]);
        $post->categories()->sync($categoryIds);

        return $post;
    }
}
