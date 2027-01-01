<?php

namespace App\Support;

/**
 * Turns the blog HTML files in database/seeders/data/blog into the HTML stored with a post.
 */
class BlogContent
{
    /** @var list<string> Photos the last call could not find; they were left out of its HTML. */
    public array $missing = [];

    public function __construct(private readonly PhotoLibrary $photos) {}

    /**
     * {{photo:key}} becomes the library photo; {{old:part-of-file-name}} the picture with that
     * file name in $currentHtml.
     */
    public function html(string $file, string $currentHtml = ''): string
    {
        $this->missing = [];
        preg_match_all('/<img\b[^>]*>/i', $currentHtml, $current);

        $html = (string) preg_replace_callback('/\{\{(photo|old):([a-z0-9-]+)\}\}/', function (array $match) use ($current): string {
            $image = $match[1] === 'photo' ? $this->photo($match[2]) : $this->oldImage($match[2], $current[0]);

            if ($image === null) {
                $this->missing[] = $match[2];
            }

            return (string) $image;
        }, trim((string) file_get_contents(self::path($file))));

        return str_replace("<p></p>\n", '', $html);
    }

    public static function path(string $name): string
    {
        return database_path('seeders/data/blog/'.$name);
    }

    public static function readingMinutes(string $html): int
    {
        return max(1, (int) ceil(str_word_count(strip_tags($html)) / 225));
    }

    private function photo(string $key): ?string
    {
        $this->photos->id($key); // fails on a key that photos.json does not list
        $media = $this->photos->find($this->photos->entries()[$key]);

        if (! $media) {
            return null;
        }

        $srcset = MediaVariants::srcset($media);

        return '<img src="'.e($media->url()).'"'
            .($srcset ? ' srcset="'.e($srcset).'" sizes="(min-width: 1024px) 760px, 100vw"' : '')
            .' alt="'.e($media->alt).'"'
            .($media->width && $media->height ? " width=\"{$media->width}\" height=\"{$media->height}\"" : '')
            .' loading="lazy" decoding="async">';
    }

    /**
     * @param  list<string>  $images
     */
    private function oldImage(string $name, array $images): ?string
    {
        foreach ($images as $image) {
            if (preg_match('/\ssrc="([^"]+)"/', $image, $src) && str_starts_with(basename($src[1]), $name)) {
                return $image;
            }
        }

        return null;
    }
}
