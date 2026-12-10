<?php

namespace App\Support\Import;

use RuntimeException;

/**
 * Read-only access to the crawl of the old site (scripts/output):
 * content-plan.json (keep/remove decision per URL), pages/*.json (captured pages),
 * media/manifest.json (downloaded files) and wp-rest/*.json (WordPress REST exports).
 */
class LegacySource
{
    /** @var array<string, array<string, mixed>>|null */
    private ?array $pages = null;

    /** @var array<string, array<string, mixed>>|null */
    private ?array $media = null;

    /** @var list<array<string, mixed>>|null */
    private ?array $plan = null;

    /** @var array<string, array<string, mixed>> */
    private array $rest = [];

    public function __construct(public readonly string $root)
    {
        if (! is_file($root.'/content-plan.json')) {
            throw new RuntimeException("No crawl found at {$root} (expected content-plan.json).");
        }
    }

    /**
     * Rows of the content plan, optionally only those of one type that are kept.
     *
     * @return list<array<string, mixed>>
     */
    public function kept(?string $type = null): array
    {
        $this->plan ??= $this->json('content-plan.json');

        return array_values(array_filter($this->plan, fn (array $row): bool => str_starts_with((string) $row['decision'], 'keep')
            && ($type === null || $row['type'] === $type)));
    }

    /**
     * Paths the plan removes (answered 410 by nginx): links to them are unwrapped.
     *
     * @return array<string, true>
     */
    public function removedPaths(): array
    {
        $this->plan ??= $this->json('content-plan.json');
        $paths = [];

        foreach ($this->plan as $row) {
            if (! str_starts_with((string) $row['decision'], 'keep')) {
                $paths[self::pathOf((string) $row['url'])] = true;
            }
        }

        return $paths;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function page(string $url): ?array
    {
        if ($this->pages === null) {
            $this->pages = [];
            foreach (glob($this->root.'/pages/*.json') ?: [] as $file) {
                $page = json_decode((string) file_get_contents($file), true);
                if (is_array($page) && isset($page['url'])) {
                    $this->pages[$page['url']] = $page;
                }
            }
        }

        return $this->pages[$url] ?? null;
    }

    /**
     * Manifest entry for a file URL (size variants resolve to their original upload).
     *
     * @return array<string, mixed>|null
     */
    public function mediaItem(string $url): ?array
    {
        if ($this->media === null) {
            $this->media = [];
            foreach ($this->json('media/manifest.json')['items'] as $item) {
                $this->media[$item['url']] = $item;
            }
        }

        $url = self::absoluteUrl($url);
        $item = $this->media[$url] ?? $this->media[strtok($url, '?') ?: $url] ?? null;

        if ($item && ! empty($item['variantOfOriginal']) && isset($this->media[$item['variantOfOriginal']])) {
            return $this->media[$item['variantOfOriginal']];
        }

        return $item;
    }

    public function mediaFile(array $item): string
    {
        return $this->root.'/'.$item['localPath'];
    }

    /**
     * A WordPress REST collection (wp-rest/{name}.json).
     *
     * @return list<array<string, mixed>>
     */
    public function rest(string $name): array
    {
        return $this->rest[$name] ??= is_file($this->root."/wp-rest/{$name}.json") ? $this->json("wp-rest/{$name}.json") : [];
    }

    public static function pathOf(string $url): string
    {
        $path = parse_url($url, PHP_URL_PATH) ?: '/';

        return rtrim($path, '/').'/';
    }

    public static function absoluteUrl(string $url): string
    {
        $url = html_entity_decode(trim($url));

        if (str_starts_with($url, '//')) {
            return 'https:'.$url;
        }

        return str_starts_with($url, '/') ? 'https://www.silverwebbuzz.com'.$url : $url;
    }

    /**
     * @return array<mixed>
     */
    private function json(string $relative): array
    {
        $data = json_decode((string) file_get_contents($this->root.'/'.$relative), true);

        if (! is_array($data)) {
            throw new RuntimeException("Could not read {$relative}.");
        }

        return $data;
    }
}
