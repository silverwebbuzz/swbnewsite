<?php

namespace App\Support\Import;

/**
 * Result of LegacyHtmlCleaner: the article HTML plus the structured parts pulled out of it.
 */
class CleanedContent
{
    public string $html = '';

    public ?string $heading = null;

    public ?string $firstParagraph = null;

    public int $words = 0;

    /** @var list<string> category links found in the old breadcrumb */
    public array $categoryUrls = [];

    /** @var array{title: string, items: list<array{question: string, answer: string}>}|array{} */
    public array $faq = [];

    public ?string $client = null;

    public ?string $subtitle = null;

    /** @var list<array{label: string, value: string}> */
    public array $facts = [];

    /** @var list<string> */
    public array $technologies = [];

    public ?string $heroImageUrl = null;
}
