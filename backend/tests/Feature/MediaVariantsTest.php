<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Support\MediaVariants;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MediaVariantsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_large_images_are_resized_and_small_ones_keep_their_size(): void
    {
        $large = $this->media('large.jpg', 'image/jpeg', $this->jpeg(2000, 1000));
        $small = $this->media('small.jpg', 'image/jpeg', $this->jpeg(600, 300));

        $this->assertTrue(app(MediaVariants::class)->generate($large));
        $this->assertTrue(app(MediaVariants::class)->generate($small));

        $this->assertSame(MediaVariants::WIDTHS, $large->variants);
        $this->assertSame([[480, 240], [768, 384], [1200, 600], [1600, 800]], $this->sizes($large));
        $this->assertSame([[480, 240], [600, 300], [600, 300], [600, 300]], $this->sizes($small));
    }

    public function test_transparent_palette_png_stays_transparent(): void
    {
        $image = imagecreate(900, 900);
        imagecolortransparent($image, imagecolorallocate($image, 255, 255, 255));
        imagefilledrectangle($image, 450, 0, 899, 899, imagecolorallocate($image, 200, 0, 0));
        $media = $this->media('logo.png', 'image/png', $this->capture(fn () => imagepng($image)));

        $this->assertTrue(app(MediaVariants::class)->generate($media));

        $copy = $this->variant($media, 480);
        $this->assertSame(127, imagecolorsforindex($copy, imagecolorat($copy, 20, 240))['alpha']);
        $this->assertSame(0, imagecolorsforindex($copy, imagecolorat($copy, 460, 240))['alpha']);
    }

    public function test_rotated_phone_photos_are_turned_upright(): void
    {
        // Where the red top-left corner of the stored pixels must end up, per EXIF orientation.
        $corners = [1 => 'tl', 2 => 'tr', 3 => 'br', 4 => 'bl', 5 => 'tl', 6 => 'tr', 7 => 'br', 8 => 'bl'];

        foreach ($corners as $orientation => $corner) {
            $media = $this->media("phone-{$orientation}.jpg", 'image/jpeg', $this->withOrientation($this->jpeg(800, 400), $orientation));
            $this->assertTrue(app(MediaVariants::class)->generate($media));

            $copy = $this->variant($media, 1600);
            [$width, $height] = [imagesx($copy), imagesy($copy)];
            $this->assertSame($orientation < 5 ? [800, 400] : [400, 800], [$width, $height], "orientation {$orientation}");

            $x = str_ends_with($corner, 'l') ? 10 : $width - 10;
            $y = str_starts_with($corner, 't') ? 10 : $height - 10;
            $colour = imagecolorsforindex($copy, imagecolorat($copy, $x, $y));
            $this->assertGreaterThan(180, $colour['red'], "orientation {$orientation}");
            $this->assertLessThan(80, $colour['blue'], "orientation {$orientation}");
        }
    }

    public function test_unreadable_files_are_reported_not_fatal(): void
    {
        $media = $this->media('broken.jpg', 'image/jpeg', 'not an image');

        $this->assertFalse(app(MediaVariants::class)->generate($media));
        $this->assertEmpty($media->fresh()->variants);
    }

    private function media(string $name, string $mimeType, string $bytes): Media
    {
        Storage::disk('public')->put("media/{$name}", $bytes);

        return Media::factory()->create(['path' => "media/{$name}", 'filename' => $name, 'mime_type' => $mimeType]);
    }

    /** Blue, with a red top-left corner. */
    private function jpeg(int $width, int $height): string
    {
        $image = imagecreatetruecolor($width, $height);
        imagefill($image, 0, 0, imagecolorallocate($image, 0, 0, 220));
        imagefilledrectangle($image, 0, 0, 100, 100, imagecolorallocate($image, 220, 0, 0));

        return $this->capture(fn () => imagejpeg($image, null, 95));
    }

    private function withOrientation(string $jpeg, int $orientation): string
    {
        $tiff = "II*\0".pack('V', 8).pack('v', 1).pack('vvVvv', 0x0112, 3, 1, $orientation, 0).pack('V', 0);
        $segment = "Exif\0\0".$tiff;

        return substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($segment) + 2).$segment.substr($jpeg, 2);
    }

    private function capture(callable $write): string
    {
        ob_start();
        $write();

        return (string) ob_get_clean();
    }

    private function variant(Media $media, int $width): \GdImage
    {
        return imagecreatefromstring(Storage::disk('public')->get(MediaVariants::variantPath($media->path, $width)));
    }

    /** @return list<array{int, int}> */
    private function sizes(Media $media): array
    {
        return array_map(function (int $width) use ($media): array {
            $copy = $this->variant($media, $width);

            return [imagesx($copy), imagesy($copy)];
        }, MediaVariants::WIDTHS);
    }
}
