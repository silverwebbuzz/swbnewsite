<?php

namespace App\Http\Requests;

use App\Models\Form;
use App\Support\Altcha;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Validates a public form submission against the form's own field list.
 * Only listed fields are accepted; everything else is ignored.
 */
class SubmitFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function form(): Form
    {
        /** @var Form */
        return $this->route('form');
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = [
            'company_website' => ['nullable', 'string', 'max:200'],
            'altcha' => [config('cms.altcha.enabled') ? 'required' : 'nullable', 'string', 'max:2000'],
            'page_url' => ['nullable', 'string', 'max:2048'],
            'referrer' => ['nullable', 'string', 'max:2048'],
            'utm' => ['nullable', 'array:source,medium,campaign,term,content'],
            'utm.*' => ['nullable', 'string', 'max:200'],
        ];

        foreach ($this->form()->fields as $field) {
            $rules[$field['name']] = [
                ! empty($field['required']) ? 'required' : 'nullable',
                ...match ($field['type']) {
                    'email' => ['string', 'email:rfc,strict', 'max:254'],
                    'tel' => ['string', 'max:40', 'regex:/^[0-9+().\-\s]{5,40}$/'],
                    'number' => ['numeric'],
                    'textarea' => ['string', 'max:5000'],
                    'select' => ['string', Rule::in($field['options'] ?? [])],
                    default => ['string', 'max:200'],
                },
            ];
        }

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return collect($this->form()->fields)->mapWithKeys(fn (array $field): array => [$field['name'] => strtolower($field['label'])])->all();
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (config('cms.altcha.enabled') && ! $this->isHoneypotFilled() && ! $validator->errors()->has('altcha') && ! app(Altcha::class)->verify($this->input('altcha'))) {
                    $validator->errors()->add('altcha', 'The spam check failed. Please reload the page and try again.');
                }
            },
        ];
    }

    /**
     * Bots fill the hidden "company_website" field; people never see it.
     */
    public function isHoneypotFilled(): bool
    {
        return filled($this->input('company_website'));
    }
}
