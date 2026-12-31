<?php

namespace App\Filament\Blocks;

use App\Models\Form;
use App\Models\Media;
use App\Models\Testimonial;
use Filament\Forms\Components\Builder;
use Filament\Forms\Components\Builder\Block;
use Filament\Forms\Components\DatePicker;
use Filament\Forms\Components\Hidden;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\RichEditor;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Grid;
use Filament\Schemas\Components\Group;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Illuminate\Support\Str;

/**
 * The page builder: one Filament block per front-end block type (frontend/lib/types.ts).
 *
 * Stored format: list of {id, type, data, settings}. The admin form works on Filament's
 * {type, data} items, so toBuilderState()/fromBuilderState() convert on fill and save.
 * Image references that are not (yet) in the media library are kept in hidden "*_ref" fields,
 * so saving a page never drops an image the form cannot edit.
 */
class BlockBuilder
{
    private const IMAGE_KEYS = ['image', 'desktop', 'mobile', 'photo', 'images', 'background'];

    /** Mirrors IconName in frontend/lib/types.ts. */
    public const ICONS = [
        'arrow-right', 'arrow-up-right', 'check', 'plus', 'phone', 'mail', 'whatsapp', 'star', 'calculator', 'code', 'cart',
        'mobile', 'spark', 'chart', 'shield', 'globe', 'layers', 'workflow', 'building', 'document', 'wallet', 'id-card', 'bank',
        'users', 'briefcase', 'receipt', 'refresh', 'office', 'headset', 'palette', 'database', 'truck', 'home', 'heart',
        'utensils', 'graduation', 'factory', 'megaphone', 'gem', 'plane', 'map-pin',
    ];

    public static function make(string $name = 'blocks'): Builder
    {
        return Builder::make($name)
            ->label('Page sections')
            ->blocks([
                self::hero(), self::serviceGrid(), self::steps(), self::stats(), self::directory(), self::comparisonTable(),
                self::pricingCards(), self::testimonials(), self::faq(), self::ctaBanner(), self::richText(), self::imageText(),
                self::gallery(), self::portfolioGrid(), self::blogList(), self::contentList(), self::contactForm(), self::logoStrip(), self::calculator(), self::eligibility(),
            ])
            ->collapsed()
            ->cloneable()
            ->reorderableWithButtons()
            ->blockPickerColumns(3)
            ->addActionLabel('Add section')
            ->blockNumbers(false)
            ->columnSpanFull();
    }

    /**
     * @param  list<array<string, mixed>>|null  $blocks
     * @return list<array{type: string, data: array<string, mixed>}>
     */
    public static function toBuilderState(?array $blocks): array
    {
        return array_map(fn (array $block): array => [
            'type' => $block['type'],
            'data' => [
                ...self::prepare($block['type'], $block['data'] ?? []),
                '_id' => $block['id'] ?? null,
                'settings' => (array) ($block['settings'] ?? []),
            ],
        ], array_values($blocks ?? []));
    }

    /**
     * @param  array<array-key, array{type: string, data: array<string, mixed>}>|null  $state
     * @return list<array{id: string, type: string, data: array<string, mixed>, settings: array<string, mixed>}>
     */
    public static function fromBuilderState(?array $state): array
    {
        $used = [];

        return array_map(function (array $item) use (&$used): array {
            $data = $item['data'] ?? [];
            $id = Str::slug((string) ($data['_id'] ?? '')) ?: $item['type'].'-'.Str::lower(Str::random(5));
            while (in_array($id, $used, true)) {
                $id .= '-'.Str::lower(Str::random(3));
            }
            $used[] = $id;
            $settings = array_filter((array) ($data['settings'] ?? []), fn (mixed $v): bool => $v !== null && $v !== '' && $v !== false);
            unset($data['_id'], $data['settings']);

            return ['id' => $id, 'type' => $item['type'], 'data' => self::restore($item['type'], $data), 'settings' => $settings];
        }, array_values($state ?? []));
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private static function prepare(string $type, array $data): array
    {
        if ($type === 'comparisonTable') {
            $data['rows'] = array_map(fn (array $row): array => [...$row, 'values' => array_map(
                fn (mixed $v): string => $v === true ? 'yes' : ($v === false ? 'no' : (string) $v), $row['values'] ?? [])], $data['rows'] ?? []);
        }

        return self::stashImageRefs($data);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private static function restore(string $type, array $data): array
    {
        $data = self::unstashImageRefs($data);

        if ($type === 'comparisonTable') {
            $data['rows'] = array_map(fn (array $row): array => [...$row, 'values' => array_map(
                fn (string $v): string|bool => match (strtolower(trim($v))) {
                    'yes' => true, 'no' => false, default => $v
                }, $row['values'] ?? [])], $data['rows'] ?? []);
        }

        return $data;
    }

    /**
     * @param  array<array-key, mixed>  $node
     * @return array<array-key, mixed>
     */
    private static function stashImageRefs(array $node): array
    {
        foreach ($node as $key => $value) {
            if (! is_array($value)) {
                continue;
            }
            $isRef = isset($value['src']) || (array_is_list($value) && isset($value[0]['src']));
            if ($isRef && in_array($key, self::IMAGE_KEYS, true)) {
                $node[$key.'_ref'] = $value;
                $node[$key] = $key === 'images' ? [] : null;
            } else {
                $node[$key] = self::stashImageRefs($value);
            }
        }

        return $node;
    }

    /**
     * @param  array<array-key, mixed>  $node
     * @return array<array-key, mixed>
     */
    private static function unstashImageRefs(array $node): array
    {
        foreach ($node as $key => $value) {
            if (is_string($key) && str_ends_with($key, '_ref')) {
                $base = substr($key, 0, -4);
                if (blank($node[$base] ?? null) && filled($value)) {
                    $node[$base] = $value;
                }
                unset($node[$key]);
            } elseif (is_array($value)) {
                $node[$key] = self::unstashImageRefs($value);
            }
        }

        return $node;
    }

    // ---------------------------------------------------------------- shared fields

    /**
     * @param  list<mixed>  $fields
     */
    private static function block(string $type, string $label, string $icon, array $fields, bool $settings = true): Block
    {
        return Block::make($type)
            ->label(fn (?array $state): string => $label.(filled($state['title'] ?? null) ? ': '.Str::limit(strip_tags((string) $state['title']), 60) : ''))
            ->icon($icon)
            ->schema([Hidden::make('_id'), ...$fields, ...($settings ? [self::settings()] : [Group::make([Select::make('tone')->options(self::tones()), TextInput::make('eyebrow')])->statePath('settings')->columns(2)])]);
    }

    private static function settings(): Section
    {
        return Section::make('Section settings')
            ->statePath('settings')
            ->schema([
                Select::make('tone')->options(self::tones())->placeholder('Default'),
                TextInput::make('eyebrow')->label('Small label above the heading')->maxLength(80),
                TextInput::make('anchor')->label('Anchor id (for #links)')->alphaDash()->maxLength(60),
                Toggle::make('numbered')->label('Show section number')->inline(false),
            ])
            ->columns(4)
            ->collapsed()
            ->compact();
    }

    /**
     * @return array<string, string>
     */
    private static function tones(): array
    {
        return ['light' => 'Light', 'muted' => 'Muted (light grey)', 'dark' => 'Dark'];
    }

    private static function title(bool $required = true): TextInput
    {
        return TextInput::make('title')->required($required)->maxLength(200)->columnSpanFull();
    }

    private static function intro(): Textarea
    {
        return Textarea::make('intro')->rows(2)->maxLength(600)->columnSpanFull();
    }

    private static function ctas(string $name = 'ctas', string $label = 'Buttons'): Repeater
    {
        return Repeater::make($name)->label($label)->schema(self::ctaFields())->columns(3)->defaultItems(0)->maxItems(3)
            ->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->collapsible()->columnSpanFull();
    }

    /**
     * @return list<mixed>
     */
    private static function ctaFields(bool $required = true): array
    {
        return [
            TextInput::make('label')->required($required)->maxLength(60),
            TextInput::make('href')->label('Link')->required($required)->maxLength(300)->placeholder('/contact-us/'),
            Select::make('variant')->options(['primary' => 'Primary (blue)', 'secondary' => 'Secondary', 'ghost' => 'Text link', 'light' => 'White (on dark)', 'outline-light' => 'Outline (on dark)'])->placeholder('Primary'),
        ];
    }

    private static function icon(string $name = 'icon'): Select
    {
        return Select::make($name)->options(array_combine(self::ICONS, self::ICONS))->searchable();
    }

    private static function media(string $name, string $label = 'Image', bool $multiple = false): Select
    {
        $select = Select::make($name)->label($label)->searchable()
            ->getSearchResultsUsing(fn (string $search): array => Media::query()->where('mime_type', 'like', 'image/%')
                ->where(fn ($q) => $q->where('alt', 'like', "%{$search}%")->orWhere('filename', 'like', "%{$search}%"))
                ->latest()->limit(30)->pluck('alt', 'id')->all())
            ->helperText('Search the media library by alt text or file name.');

        return $multiple
            ? $select->multiple()->getOptionLabelsUsing(fn (array $values): array => Media::query()->whereKey($values)->pluck('alt', 'id')->all())
            : $select->getOptionLabelUsing(fn (mixed $value): ?string => Media::query()->find($value)?->alt);
    }

    /**
     * Media select plus the hidden holder for an image that is not in the library yet.
     *
     * @return list<mixed>
     */
    private static function image(string $name, string $label = 'Image', bool $multiple = false): array
    {
        return [self::media($name, $label, $multiple), Hidden::make($name.'_ref')];
    }

    private static function strings(string $name, string $label, string $placeholder = ''): Repeater
    {
        return Repeater::make($name)->label($label)->simple(TextInput::make('value')->required()->maxLength(500)->placeholder($placeholder))->defaultItems(0)->columnSpanFull();
    }

    // ---------------------------------------------------------------- blocks

    private static function hero(): Block
    {
        return self::block('hero', 'Hero', 'heroicon-o-star', [
            Textarea::make('title')->required()->rows(2)->maxLength(200)->columnSpanFull(),
            Textarea::make('lead')->rows(3)->maxLength(600)->columnSpanFull(),
            self::ctas(),
            TextInput::make('note')->label('Small note under the buttons')->maxLength(200)->columnSpanFull(),
            Repeater::make('stats')->schema([TextInput::make('value')->required()->maxLength(20), TextInput::make('label')->required()->maxLength(120)])
                ->columns(2)->defaultItems(0)->maxItems(4)->collapsible()->columnSpanFull(),
            Repeater::make('breadcrumbs')->schema([TextInput::make('label')->required(), TextInput::make('href')->label('Link (leave empty for the current page)')])
                ->columns(2)->defaultItems(0)->collapsible()->collapsed()->columnSpanFull(),
            Group::make(self::image('background', 'Background photo (optional, shown dimmed behind the text)'))->columnSpanFull(),
            Section::make('Side panel')->statePath('media')->schema([
                Select::make('kind')->label('Show')->options(['paths' => '"What do you need help with?" card', 'image' => 'One image', 'showcase' => 'Project screenshots'])->placeholder('Nothing (text only)')->live(),
                TextInput::make('title')->label('Card title')->visible(fn (Get $get): bool => $get('kind') === 'paths'),
                Repeater::make('items')->label('Card links')->visible(fn (Get $get): bool => $get('kind') === 'paths')->schema([
                    TextInput::make('label')->required(), TextInput::make('text')->required(), TextInput::make('href')->label('Link')->required(),
                    self::icon()->required(), TextInput::make('badge')->maxLength(20),
                ])->columns(5)->maxItems(6)->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->collapsible(),
                Group::make(self::image('image'))->visible(fn (Get $get): bool => $get('kind') === 'image'),
                Group::make(self::image('images', 'Screenshots', multiple: true))->visible(fn (Get $get): bool => $get('kind') === 'showcase'),
            ])->collapsible()->columnSpanFull(),
        ], settings: false);
    }

    private static function serviceItemFields(): array
    {
        return [
            TextInput::make('title')->required()->maxLength(120),
            TextInput::make('href')->label('Link')->maxLength(300),
            self::icon(),
            TextInput::make('badge')->maxLength(40),
            Textarea::make('text')->rows(2)->maxLength(400)->columnSpanFull(),
            Group::make(self::image('image', 'Photo (cards only, optional)'))->columnSpanFull(),
            Repeater::make('links')->schema([TextInput::make('label')->required(), TextInput::make('href')->label('Link')->required()])
                ->columns(2)->defaultItems(0)->collapsible()->collapsed()->columnSpanFull(),
        ];
    }

    private static function serviceGrid(): Block
    {
        return self::block('serviceGrid', 'Service grid', 'heroicon-o-squares-2x2', [
            self::title(), self::intro(),
            Grid::make(2)->schema([
                Select::make('variant')->options(['cards' => 'Cards', 'lists' => 'Columns with link lists', 'feature' => 'Two large panels', 'tiles' => 'Compact tiles (A to Z)'])->default('cards')->required(),
                Select::make('columns')->options([2 => '2', 3 => '3', 4 => '4'])->placeholder('Default'),
            ]),
            Repeater::make('items')->label('Items')->schema([...self::serviceItemFields(), self::ctas()])->columns(4)->defaultItems(0)
                ->itemLabel(fn (array $state): ?string => $state['title'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            Repeater::make('groups')->label('Groups (tiles only)')->schema([
                TextInput::make('title')->required(), Select::make('tone')->options(['brand' => 'Red accent', 'neutral' => 'Blue accent']),
                TextInput::make('unit')->label('Count label')->placeholder('services')->helperText('Shown after the number of items, e.g. "6 technologies".'),
                TextInput::make('intro')->columnSpanFull(),
                Repeater::make('items')->schema(self::serviceItemFields())->columns(4)->itemLabel(fn (array $state): ?string => $state['title'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            ])->columns(2)->defaultItems(0)->itemLabel(fn (array $state): ?string => $state['title'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            Textarea::make('note')->label('Small print under the grid')->rows(2)->columnSpanFull(),
        ]);
    }

    private static function steps(): Block
    {
        return self::block('steps', 'Steps / process', 'heroicon-o-list-bullet', [
            self::title(), self::intro(),
            Repeater::make('steps')->schema([TextInput::make('title')->required()->maxLength(120), Textarea::make('text')->required()->rows(2)->maxLength(500)])
                ->itemLabel(fn (array $state): ?string => $state['title'] ?? null)->collapsible()->columnSpanFull(),
        ]);
    }

    private static function stats(): Block
    {
        return self::block('stats', 'Key figures', 'heroicon-o-chart-bar', [
            self::title(false), self::intro(),
            Select::make('variant')->options(['row' => 'Big numbers in a row', 'table' => 'Rows'])->default('row'),
            Repeater::make('items')->schema([TextInput::make('value')->required()->maxLength(30), TextInput::make('label')->required()->maxLength(200)])->columns(2)->columnSpanFull(),
        ]);
    }

    private static function directory(): Block
    {
        return self::block('directory', 'Directory (e.g. free zones)', 'heroicon-o-map-pin', [
            self::title(), self::intro(),
            Repeater::make('stats')->schema([TextInput::make('value')->required()->maxLength(20), TextInput::make('label')->required()])->columns(2)->maxItems(3)->defaultItems(0)->columnSpanFull(),
            Repeater::make('groups')->schema([
                TextInput::make('title')->required(),
                Repeater::make('items')->schema([TextInput::make('label')->required(), TextInput::make('href')->label('Link (optional)')])->columns(2),
            ])->itemLabel(fn (array $state): ?string => $state['title'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            Textarea::make('note')->rows(2)->columnSpanFull(),
            self::ctas(),
            Group::make(self::image('background', 'Background photo (optional, dark sections only)'))->columnSpanFull(),
        ]);
    }

    private static function comparisonTable(): Block
    {
        return self::block('comparisonTable', 'Comparison table', 'heroicon-o-table-cells', [
            self::title(), self::intro(),
            TagsInput::make('columns')->required()->columnSpanFull(),
            TextInput::make('highlightColumn')->label('Highlighted column (0 = first)')->numeric()->minValue(0),
            Repeater::make('rows')->schema([
                TextInput::make('label')->required(),
                TagsInput::make('values')->helperText('One value per column. Type "yes" for a tick and "no" for a cross.'),
            ])->columns(2)->columnSpanFull(),
            Textarea::make('note')->rows(2)->columnSpanFull(),
        ]);
    }

    private static function pricingCards(): Block
    {
        return self::block('pricingCards', 'Pricing cards', 'heroicon-o-currency-dollar', [
            self::title(), self::intro(),
            TextInput::make('currency')->maxLength(5),
            DatePicker::make('publishedOn')->label('Prices as published on')->native(false)
                ->helperText('Required by the price rules. Leave empty to use the site-wide date from Settings.'),
            Repeater::make('plans')->schema([
                TextInput::make('name')->required(), TextInput::make('price'), TextInput::make('period'), Toggle::make('featured')->inline(false),
                Textarea::make('description')->rows(2)->columnSpanFull(),
                self::strings('features', 'Features'),
                Section::make('Button')->schema(self::ctaFields(false))->statePath('cta')->compact()->columns(3)->columnSpanFull(),
            ])->columns(4)->itemLabel(fn (array $state): ?string => $state['name'] ?? null)->collapsible()->columnSpanFull(),
            Textarea::make('disclaimer')->rows(2)->columnSpanFull(),
        ]);
    }

    private static function testimonials(): Block
    {
        return self::block('testimonials', 'Testimonials', 'heroicon-o-chat-bubble-left-right', [
            self::title(),
            Select::make('testimonial_ids')->label('Pick from Testimonials')->multiple()->searchable()
                ->options(fn (): array => Testimonial::query()->where('is_active', true)->orderBy('sort')->pluck('name', 'id')->all())
                ->helperText('If you pick any, they replace the quotes typed below.')->columnSpanFull(),
            Repeater::make('items')->label('Quotes typed here')->schema([
                Textarea::make('quote')->required()->rows(3)->columnSpanFull(),
                TextInput::make('name')->required(), TextInput::make('role'), TextInput::make('company'),
                Select::make('rating')->options([5 => '5', 4 => '4', 3 => '3']),
            ])->columns(4)->defaultItems(0)->itemLabel(fn (array $state): ?string => $state['name'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
        ]);
    }

    private static function faq(): Block
    {
        return self::block('faq', 'FAQ', 'heroicon-o-question-mark-circle', [
            self::title(), self::intro(),
            Repeater::make('items')->label('Questions')->schema([TextInput::make('question')->required()->maxLength(250), Textarea::make('answer')->required()->rows(3)->maxLength(2000)])
                ->itemLabel(fn (array $state): ?string => $state['question'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
        ]);
    }

    private static function ctaBanner(): Block
    {
        return self::block('ctaBanner', 'Call-to-action banner', 'heroicon-o-megaphone', [
            self::title(), Textarea::make('text')->rows(2)->columnSpanFull(), self::ctas(),
        ], settings: false);
    }

    private static function richText(): Block
    {
        return self::block('richText', 'Rich text', 'heroicon-o-document-text', [
            self::title(false),
            RichEditor::make('html')->label('Text')->required()->columnSpanFull(),
            Group::make(self::image('image', 'Photo under the heading (optional, needs a title)'))->columnSpanFull(),
        ]);
    }

    private static function imageText(): Block
    {
        return self::block('imageText', 'Image and text', 'heroicon-o-photo', [
            self::title(),
            self::strings('body', 'Paragraphs'),
            self::strings('bullets', 'Bullet points'),
            ...self::image('image'),
            Select::make('imageSide')->options(['left' => 'Image on the left', 'right' => 'Image on the right'])->default('right'),
            self::ctas(),
        ]);
    }

    private static function gallery(): Block
    {
        return self::block('gallery', 'Gallery', 'heroicon-o-rectangle-group', [
            self::title(false),
            Repeater::make('images')->schema([self::media('media_id')->required(), TextInput::make('caption')])->columns(2)->columnSpanFull(),
            Hidden::make('images_ref'),
        ]);
    }

    private static function portfolioGrid(): Block
    {
        return self::block('portfolioGrid', 'Portfolio grid', 'heroicon-o-computer-desktop', [
            self::title(), self::intro(),
            Repeater::make('items')->schema([
                TextInput::make('name')->required(), TextInput::make('category')->required(), TextInput::make('domain'), TextInput::make('href')->label('Link'),
                ...self::image('desktop', 'Desktop screenshot'), ...self::image('mobile', 'Phone screenshot (optional)'),
            ])->columns(4)->itemLabel(fn (array $state): ?string => $state['name'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            Section::make('Button')->schema(self::ctaFields(false))->statePath('cta')->compact()->columns(3)->columnSpanFull(),
        ]);
    }

    private static function blogList(): Block
    {
        return self::block('blogList', 'Blog list', 'heroicon-o-newspaper', [
            self::title(), self::intro(),
            Repeater::make('posts')->schema([
                TextInput::make('title')->required(), TextInput::make('href')->label('Link')->required(), TextInput::make('category'), DatePicker::make('date')->native(false),
                TextInput::make('readingMinutes')->numeric(), Textarea::make('excerpt')->rows(2)->columnSpanFull(),
            ])->columns(5)->itemLabel(fn (array $state): ?string => $state['title'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            Section::make('Button')->schema(self::ctaFields(false))->statePath('cta')->compact()->columns(3)->columnSpanFull(),
        ]);
    }

    private static function contentList(): Block
    {
        return self::block('contentList', 'Automatic list (blog, case studies, Q&A)', 'heroicon-o-queue-list', [
            self::title(false), self::intro(),
            Select::make('source')->label('Show')->required()->default('post')
                ->options(['post' => 'Blog posts', 'caseStudy' => 'Case studies', 'question' => 'Q&A']),
            TextInput::make('perPage')->label('Items per page')->numeric()->minValue(3)->maxValue(48)->default(12)
                ->helperText('Newest first. Further pages are at /page/2/, /page/3/ …'),
        ]);
    }

    private static function contactForm(): Block
    {
        return self::block('contactForm', 'Contact form', 'heroicon-o-envelope', [
            self::title(), self::intro(),
            Select::make('formKey')->label('Form')->required()->options(fn (): array => Form::query()->pluck('name', 'key')->all())
                ->helperText('Fields are edited under CRM → Forms.'),
            TextInput::make('submitLabel')->label('Button text')->required()->default('Send message'),
            TextInput::make('successMessage')->label('Message after sending (optional)')->maxLength(200)->columnSpanFull(),
            Textarea::make('consent')->rows(2)->columnSpanFull(),
            Repeater::make('aside')->label('Contact rows beside the form')->schema([TextInput::make('label')->required(), TextInput::make('value')->required(), TextInput::make('href')->label('Link')])
                ->columns(3)->defaultItems(0)->collapsible()->collapsed()->columnSpanFull(),
            Group::make(self::image('background', 'Background photo (optional, dark sections only)'))->columnSpanFull(),
        ]);
    }

    private static function logoStrip(): Block
    {
        return self::block('logoStrip', 'Logo strip', 'heroicon-o-building-office', [
            self::title(false),
            Repeater::make('items')->schema([TextInput::make('name')->required(), ...self::image('image', 'Logo')])->columns(2)->columnSpanFull(),
        ], settings: false);
    }

    private static function calculator(): Block
    {
        $routeOptions = ['freezone' => 'Free zone', 'mainland' => 'Mainland', 'offshore' => 'Offshore'];
        $officeOptions = ['flexi' => 'Flexi or shared desk', 'office' => 'Private office'];

        return self::block('calculator', 'Cost calculator', 'heroicon-o-calculator', [
            self::title(), self::intro(), Textarea::make('note')->rows(2)->columnSpanFull(),
            TextInput::make('currency')->default('AED')->maxLength(5),
            TextInput::make('formAnchor')->label('Quote form anchor')->default('recommendation')->helperText('The id of the contact form on this page.'),
            Select::make('formKey')->label('Form for the last step')->options(fn (): array => Form::query()->pluck('name', 'key')->all())
                ->helperText('Leads arrive under this form, with the calculator answers. Empty uses "Setup calculator".'),
            TextInput::make('submitLabel')->label('Button text')->maxLength(60),
            Textarea::make('consent')->label('Consent text under the form')->rows(2)->columnSpanFull(),
            DatePicker::make('publishedOn')->label('Amounts as published on')->native(false)
                ->helperText('Shown with any amount. Leave empty to use the site-wide date from Settings.'),
            Repeater::make('activities')->label('Business activities (step 1)')->schema([TextInput::make('label')->required()->maxLength(120), TextInput::make('text')->label('Examples')->maxLength(160)])
                ->columns(2)->defaultItems(0)->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            self::strings('reasons', 'Reasons for setting up (step 2)'),
            Repeater::make('routes')->label('Route choices')->helperText('A route with the key "unsure" shows the items that free zone and mainland share.')
                ->schema([TextInput::make('key')->required(), TextInput::make('label')->required()])
                ->columns(2)->collapsible()->collapsed()->columnSpanFull(),
            Repeater::make('offices')->label('Office choices')->schema([TextInput::make('key')->required(), TextInput::make('label')->required()])
                ->columns(2)->collapsible()->collapsed()->columnSpanFull(),
            Repeater::make('lines')->label('Cost items')->schema([
                TextInput::make('label')->required()->columnSpan(2),
                Select::make('per')->options(['company' => 'Once per company', 'visa' => 'Per visa'])->default('company')->required(),
                TextInput::make('amount')->numeric()->minValue(0)->helperText('Only a fee you hold with its publication date. Empty shows "In your quote".'),
                Select::make('routes')->label('Applies to routes')->multiple()->options($routeOptions),
                Select::make('offices')->label('Only with office')->multiple()->options($officeOptions),
                Toggle::make('visasOnly')->label('Only when visas are chosen')->inline(false),
            ])->columns(4)->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
        ]);
    }

    private static function eligibility(): Block
    {
        return self::block('eligibility', 'Eligibility check', 'heroicon-o-clipboard-document-check', [
            self::title(), self::intro(),
            Textarea::make('note')->label('Note under the check')->rows(2)->columnSpanFull(),
            TextInput::make('question')->label('First question')->maxLength(160),
            TextInput::make('service')->label('Service name on the lead')->maxLength(200),
            Select::make('formKey')->label('Form for the last step')->options(fn (): array => Form::query()->pluck('name', 'key')->all())
                ->helperText('Leads arrive under this form, with the answers and result. Empty uses "Golden visa check".'),
            TextInput::make('submitLabel')->label('Button text')->maxLength(60),
            Textarea::make('consent')->label('Consent text under the form')->rows(2)->columnSpanFull(),
            Repeater::make('routes')->label('Routes')->schema([
                TextInput::make('label')->required()->maxLength(120),
                TextInput::make('text')->label('Short description')->maxLength(200),
                TextInput::make('term')->label('Visa length, as published')->maxLength(200)->columnSpanFull(),
                Repeater::make('questions')->schema([
                    TextInput::make('label')->label('Question')->required()->maxLength(200)->columnSpanFull(),
                    Repeater::make('options')->label('Answers')->schema([
                        TextInput::make('label')->label('Answer')->required()->maxLength(160),
                        Select::make('result')->options(['yes' => 'Meets the rule', 'maybe' => 'Needs a closer look', 'no' => 'Does not meet it'])->default('yes')->required(),
                        TextInput::make('note')->label('Reason shown in the result')->maxLength(300),
                    ])->columns(3)->columnSpanFull(),
                ])->defaultItems(0)->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->collapsible()->collapsed()->columnSpanFull()
                    ->helperText('The lowest answer decides the result. Leave empty for a "Not sure" route.'),
                self::strings('documents', 'Documents usually needed'),
            ])->columns(2)->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
        ]);
    }
}
