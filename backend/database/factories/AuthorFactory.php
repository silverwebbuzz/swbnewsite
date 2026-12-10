<?php

namespace Database\Factories;

use App\Models\Author;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Author>
 */
class AuthorFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->name();

        return [
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'job_title' => fake()->jobTitle(),
            'bio' => fake()->sentence(20),
            'links' => [['label' => 'LinkedIn', 'url' => 'https://www.linkedin.com/in/example']],
        ];
    }
}
