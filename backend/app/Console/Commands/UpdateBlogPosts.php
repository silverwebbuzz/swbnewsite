<?php

namespace App\Console\Commands;

use App\Models\Post;
use App\Support\BlogContent;
use App\Support\ContentChecksum;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

/**
 * Replaces the title, summary, search texts, body and questions of existing posts with the ones in
 * database/seeders/data/blog (updates.json plus updates/<slug>.html). A post is changed only while
 * it still has exactly the content the update was written for ("replaces" in updates.json), so
 * edits made in the admin are never lost. The old version stays in the post's revisions.
 */
#[Signature('cms:blog-updates
    {--only=* : Limit to these slugs}
    {--dry-run : Show what would change without saving}')]
#[Description('Update existing blog posts with the new texts in database/seeders/data/blog/updates')]
class UpdateBlogPosts extends Command
{
    public function handle(BlogContent $content): int
    {
        $updates = json_decode(File::get(BlogContent::path('updates.json')), true, flags: JSON_THROW_ON_ERROR);
        $only = $this->option('only');
        $failed = false;

        foreach ($updates as $update) {
            if ($only && ! in_array($update['slug'], $only, true)) {
                continue;
            }

            $path = "/blog/{$update['slug']}/";
            $post = Post::query()->where('path', $path)->first();

            if (! $post) {
                $this->components->warn("Not found: {$path}");
                $failed = true;

                continue;
            }

            $new = $this->newContent($post, $update, $content);
            $current = self::checksum($post->only(array_keys($new)));

            if ($current === self::checksum($new)) {
                $this->line("  already up to date: {$path}");
            } elseif ($current !== $update['replaces']) {
                $this->components->warn("Skipped, edited in the admin: {$path}");
            } elseif ($content->missing) {
                $this->components->error('Skipped, photos missing ('.implode(', ', $content->missing)."). Run cms:photos first: {$path}");
                $failed = true;
            } elseif ($this->option('dry-run')) {
                $this->line("  would update: {$path}");
            } else {
                $post->update([...$new, 'reading_minutes' => BlogContent::readingMinutes($this->body($new['blocks']))]);
                $this->line("  updated: {$path}");
            }
        }

        return $failed ? self::FAILURE : self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $content  title, excerpt, seo and blocks
     */
    public static function checksum(array $content): string
    {
        return ContentChecksum::make($content);
    }

    /**
     * @param  array<string, mixed>  $update
     * @return array{title: string, excerpt: string, seo: array<string, mixed>, blocks: list<array<string, mixed>>}
     */
    private function newContent(Post $post, array $update, BlogContent $content): array
    {
        $blocks = $post->blocks ?? [];
        $html = $content->html("updates/{$update['slug']}.html", $this->body($blocks));

        foreach ($blocks as &$block) {
            if ($block['type'] === 'richText') {
                $block['data']['html'] = $html;
            } elseif ($block['type'] === 'faq') {
                $block['data']['items'] = array_map(fn (array $item): array => ['question' => $item[0], 'answer' => $item[1]], $update['faq']);
            }
        }

        return [
            'title' => $update['title'],
            'excerpt' => $update['excerpt'],
            'seo' => [...($post->seo ?? []), ...$update['seo']],
            'blocks' => $blocks,
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $blocks
     */
    private function body(array $blocks): string
    {
        return (string) (collect($blocks)->firstWhere('type', 'richText')['data']['html'] ?? '');
    }
}
