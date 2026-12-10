<?php

namespace Database\Factories;

use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Media>
 */
class MediaFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'disk' => 'public',
            'path' => 'media/'.now()->format('Y/m').'/'.fake()->unique()->slug(2).'.webp',
            'filename' => 'image.webp',
            'mime_type' => 'image/webp',
            'size' => 1024,
            'width' => 1200,
            'height' => 800,
            'alt' => fake()->sentence(4),
        ];
    }
}
