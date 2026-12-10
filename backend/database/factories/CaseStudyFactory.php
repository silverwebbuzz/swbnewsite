<?php

namespace Database\Factories;

use App\Enums\ContentStatus;
use App\Models\CaseStudy;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CaseStudy>
 */
class CaseStudyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(4),
            'path' => '/case-study/'.fake()->unique()->slug(3).'/',
            'status' => ContentStatus::Published,
            'published_at' => now()->subDay(),
            'excerpt' => fake()->sentence(),
            'blocks' => [['id' => 'intro', 'type' => 'richText', 'data' => ['title' => 'Intro', 'html' => '<p>'.fake()->paragraph().'</p>']]],
            'seo' => ['title' => fake()->sentence(5), 'description' => fake()->sentence(12)],
            'client' => fake()->company(),
        ];
    }
}
