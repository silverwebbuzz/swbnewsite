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
    private const IMAGE_KEYS = ['image', 'desktop', 'mobile', 'photo', 'background'];

    /** @var Collection<int, Media> */
    private Collection $media;

    /** Page number for contentList blocks (/blogs/page/2/). */
    private int $listPage = 1;

    /**
     * @param  list<array<string, mixed>>|null  $blocks
     * @return list<array<string, mixed>>
     */
    public function hydrate(?array $blocks, int $listPage = 1): array
    {
        $this->listPage = max(1, $listPage);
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
            'pricingCards' => $this->withPriceDate($data, array_filter(array_column($data['plans'] ?? [], 'price'), fn (mixed $price): bool => filled($price)) !== []),
            'calculator' => $this->withPriceDate($this->withFormFields(['formKey' => 'setup-estimate', ...$data]), array_filter(array_column($data['lines'] ?? [], 'amount'), fn (mixed $amount): bool => is_numeric($amount)) !== []),
            'eligibility' => $this->withFormFields(['formKey' => 'golden-visa-check', ...$data]),
            'richText' => [...$data, 'html' => Str::sanitizeHtml((string) ($data['html'] ?? ''))],
            'contentList' => $this->withContentList($data),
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
     * Prices are only shown with their "as published on" date: the block's own date, else the
     * site-wide one from Settings. Blocks with no prices get no date.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function withPriceDate(array $data, bool $hasPrices): array
    {
        $date = $hasPrices ? (($data['publishedOn'] ?? null) ?: Setting::read('pricesPublishedOn')) : null;

        return [...array_diff_key($data, ['publishedOn' => true]), ...($date ? ['publishedOn' => $date] : [])];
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
     * Listing of published posts, case studies or Q&A, one page at a time.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function withContentList(array $data): array
    {
        $perPage = max(1, min(48, (int) ($data['perPage'] ?? 12)));
        $source = array_key_exists((string) ($data['source'] ?? ''), ContentCards::SOURCES) ? (string) $data['source'] : 'post';
        $paginator = ContentCards::paginate($source, $perPage, $this->listPage,
            isset($data['category_id']) ? (int) $data['category_id'] : null, isset($data['tag_id']) ? (int) $data['tag_id'] : null);

        return [
            ...Arr::except($data, ['category_id', 'tag_id']),
            'source' => $source,
            'items' => $paginator->getCollection()->map(fn ($item): array => ContentCards::card($item))->values()->all(),
            'pagination' => ['page' => $paginator->currentPage(), 'lastPage' => $paginator->lastPage(), 'total' => $paginator->total()],
        ];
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
