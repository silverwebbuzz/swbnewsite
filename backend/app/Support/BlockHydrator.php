<?php

namespace App\Support;

use App\Models\Form;
use App\Models\Media;
use App\Models\Setting;
use App\Models\Testimonial;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Turns blocks as stored by the admin into the exact shape the front end renders:
 * media ids become image references, form keys bring their fields, testimonial ids
 * become quotes, and rich text is sanitised.
 */
class BlockHydrator
{
    private const IMAGE_KEYS = ['image', 'desktop', 'mobile', 'photo'];

    /** @var Collection<int, Media> */
    private Collection $media;

    /**
     * @param  list<array<string, mixed>>|null  $blocks
     * @return list<array<string, mixed>>
     */
    public function hydrate(?array $blocks): array
    {
        $blocks = array_values($blocks ?? []);
        $this->media = Media::query()->whereKey($this->collectMediaIds($blocks))->get()->keyBy('id');

        return array_map(fn (array $block): array => $this->hydrateBlock($block), $blocks);
    }

    /**
     * @param  array<string, mixed>  $block
     * @return array<string, mixed>
     */
    private function hydrateBlock(array $block): array
    {
        $data = $this->hydrateImages($block['data'] ?? []);

        $data = match ($block['type'] ?? null) {
            'contactForm' => $this->withFormFields($data),
            'testimonials' => $this->withTestimonials($data),
            'pricingCards' => [...$data, 'publishedOn' => ($data['publishedOn'] ?? null) ?: Setting::read('pricesPublishedOn')],
            'richText' => [...$data, 'html' => Str::sanitizeHtml((string) ($data['html'] ?? ''))],
            default => $data,
        };

        return [
            'id' => (string) ($block['id'] ?? Str::random(8)),
            'type' => $block['type'] ?? 'richText',
            'data' => $data,
            'settings' => (object) array_filter($block['settings'] ?? [], fn (mixed $value): bool => $value !== null && $value !== ''),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function hydrateImages(array $data): array
    {
        foreach ($data as $key => $value) {
            if (in_array($key, self::IMAGE_KEYS, true) && is_numeric($value)) {
                $data[$key] = $this->media->get((int) $value)?->toImageRef();
            } elseif ($key === 'images' && is_array($value)) {
                $data[$key] = array_values(array_filter(array_map(fn (mixed $image): ?array => match (true) {
                    is_numeric($image) => $this->media->get((int) $image)?->toImageRef(),
                    is_array($image) && isset($image['media_id']) => ($ref = $this->media->get((int) $image['media_id'])?->toImageRef())
                        ? [...$ref, 'caption' => $image['caption'] ?? null] : null,
                    default => $image,
                }, $value)));
            } elseif (is_array($value)) {
                $data[$key] = $this->hydrateImages($value);
            }
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function withFormFields(array $data): array
    {
        $form = Form::query()->where('key', $data['formKey'] ?? null)->where('is_active', true)->first();

        return $form ? [...$data, 'fields' => $form->fields] : $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function withTestimonials(array $data): array
    {
        $ids = Arr::wrap($data['testimonial_ids'] ?? []);

        if ($ids === []) {
            return $data;
        }

        $quotes = Testimonial::query()->whereKey($ids)->where('is_active', true)->get()->sortBy(fn (Testimonial $t): int|false => array_search($t->id, $ids));

        return Arr::except([...$data, 'items' => $quotes->map(fn (Testimonial $t): array => array_filter([
            'quote' => $t->quote,
            'name' => $t->name,
            'role' => $t->role,
            'company' => $t->company,
            'rating' => $t->rating,
        ]))->values()->all()], 'testimonial_ids');
    }

    /**
     * @param  array<mixed>  $value
     * @return list<int>
     */
    private function collectMediaIds(array $value): array
    {
        $ids = [];

        array_walk_recursive($value, function (mixed $item, int|string $key) use (&$ids): void {
            if ((in_array($key, self::IMAGE_KEYS, true) || $key === 'media_id' || is_int($key)) && is_numeric($item)) {
                $ids[] = (int) $item;
            }
        });

        return array_values(array_unique($ids));
    }
}
