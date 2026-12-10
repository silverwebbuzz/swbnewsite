<?php

namespace App\Models;

use Database\Factories\FormFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Form definition. ContactForm blocks reference a form by key; the API validates
 * submissions against these fields.
 *
 * @property list<array{name: string, label: string, type: string, required?: bool, options?: list<string>, autoComplete?: string, half?: bool}> $fields
 */
#[Fillable(['key', 'name', 'fields', 'notify_email', 'success_message', 'is_active'])]
class Form extends Model
{
    /** @use HasFactory<FormFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['fields' => 'array', 'is_active' => 'boolean'];
    }

    /**
     * @return HasMany<Lead, $this>
     */
    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class);
    }
}
