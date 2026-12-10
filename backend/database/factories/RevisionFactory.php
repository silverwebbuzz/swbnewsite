<?php

namespace Database\Factories;

use App\Models\Page;
use App\Models\Revision;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Revision>
 */
class RevisionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'revisionable_type' => Page::class,
            'revisionable_id' => Page::factory(),
            'data' => ['title' => fake()->sentence()],
            'created_at' => now(),
        ];
    }
}
