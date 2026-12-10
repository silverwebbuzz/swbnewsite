<?php

namespace App\Support\Import;

use Dom\Element;
use Dom\HTMLDocument;
use Dom\Node;
use Dom\Text;
use Illuminate\Support\Str;

/**
 * Turns the main-content HTML captured from the old WordPress pages into clean article HTML.
 *
 * Removes the theme's furniture (breadcrumbs, share bar, author box, related posts, contact
 * forms, repeated "success stories" and testimonial sections), flattens page-builder wrappers,
 * and pulls structured parts out: FAQs, case-study facts and technologies, the hero image.
 * Images and links are rewritten by the callbacks the importer passes in.
 *
 * The visible wording is never changed: only markup and repeated site-wide sections go.
 */
class LegacyHtmlCleaner
{
    /** Headings that start a section repeated on many old pages (dropped up to the next h2). */
    private const BOILERPLATE_SECTIONS = [
        'our success stories', 'what client says about silver webbuzz?', 'work speaks louder than words',
        'ready to start your project', 'contact us now to transform your idea into to real', 'start your project with us',
        'why choose silverwebbuzz?',
    ];

    /** Case-study fact labels (an h3 label followed by a paragraph value). */
    private const FACT_LABELS = ['industry', 'team', 'duration', 'launched', 'country', 'rating'];

    /** Small uppercase labels above case-study headings. */
    private const EYEBROWS = ['about the project', 'see what we solved', 'challenges we had', 'final milestone'];

    private HTMLDocument $doc;

    private Element $body;

    /**
     * @param  string  $profile  post | question | caseStudy | page
     * @param  callable(string $src, string $alt): ?array{src: string, srcset: ?string, width: ?int, height: ?int, alt: string}  $resolveImage
     * @param  callable(string $href): ?string  $resolveLink  new href, or null to unwrap the link
     */
    public function clean(string $html, string $profile, callable $resolveImage, callable $resolveLink, ?string $featuredUrl = null): CleanedContent
    {
        $this->doc = HTMLDocument::createFromString('<!DOCTYPE html><html><body>'.$html.'</body></html>', LIBXML_NOERROR | LIBXML_COMPACT);
        $this->body = $this->doc->body;
        $result = new CleanedContent;

        $this->removeComments($this->body);
        $this->removeAll('script, style, noscript, form, input, select, textarea, svg, iframe, video, audio, link, meta');
        $this->buttonsToHeadings();
        $this->unwrapAll('span, font, div, section, article, header, footer, main, aside, center, figure, figcaption');
        $result->categoryUrls = $this->removeBreadcrumbs();
        $this->wrapLooseText();
        $this->normalizeWhitespace($this->body);
        $this->removeFurniture();

        $h1 = $this->doc->querySelector('h1');
        $result->heading = $h1 ? $this->text($h1) : null;
        $h1?->remove();

        match ($profile) {
            'post', 'question' => $this->cutAtAuthorBox(),
            'caseStudy' => $this->caseStudy($result),
            default => $this->removeBoilerplateSections(),
        };

        if ($profile === 'post' || $profile === 'question' || $profile === 'page') {
            $result->faq = $this->extractFaq();
        }

        if ($featuredUrl !== null) {
            $this->removeLeadingImage($featuredUrl);
        }

        if ($profile === 'page') {
            $this->removeDecorativeImages();
        }

        $this->rewriteImages($resolveImage);
        $this->rewriteLinks($resolveLink);
        $this->removeEmpty();
        $this->normalizeHeadingLevels();

        if ($profile === 'page') {
            $this->groupImageRuns();
        }

        $result->html = trim(preg_replace("/\n{2,}/", "\n", $this->body->innerHTML) ?? '');
        $result->words = str_word_count(strip_tags($result->html.' '.collect($result->faq)->flatten()->implode(' ')));
        $result->firstParagraph = $this->firstParagraph();

        return $result;
    }

    private function removeComments(Node $node): void
    {
        foreach (iterator_to_array($node->childNodes) as $child) {
            if ($child->nodeType === XML_COMMENT_NODE) {
                $child->parentNode?->removeChild($child);
            } elseif ($child->hasChildNodes()) {
                $this->removeComments($child);
            }
        }
    }

    private function removeAll(string $selector): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll($selector)) as $el) {
            $el->remove();
        }
    }

    private function unwrapAll(string $selector): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll($selector)) as $el) {
            $this->unwrap($el);
        }
    }

    private function unwrap(Element $el): void
    {
        $el->replaceWith(...iterator_to_array($el->childNodes));
    }

    /** Accordion questions were <button>s; keep them as h3 so the text and outline survive. */
    private function buttonsToHeadings(): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll('button')) as $button) {
            $text = trim(preg_replace('/\s*[+−–-]\s*$/u', '', $this->text($button)) ?? '');

            if ($text === '') {
                $button->remove();

                continue;
            }

            $h3 = $this->doc->createElement('h3');
            $h3->textContent = $text;
            $button->replaceWith($h3);
        }
    }

    /**
     * "Home » Marketing » Title" paragraphs. Returns the links in between (the post's categories).
     *
     * @return list<string>
     */
    private function removeBreadcrumbs(): array
    {
        $urls = [];

        foreach (iterator_to_array($this->body->querySelectorAll('p')) as $p) {
            $first = $p->querySelector('a');

            if ($first && str_contains($p->textContent, '»') && strtolower(trim($first->textContent)) === 'home') {
                foreach (iterator_to_array($p->querySelectorAll('a')) as $i => $a) {
                    if ($i > 0) {
                        $urls[] = (string) $a->getAttribute('href');
                    }
                }
                $p->remove();
            }
        }

        return $urls;
    }

    /** Page-builder text widgets left bare text between blocks: give it a paragraph. */
    private function wrapLooseText(): void
    {
        foreach (iterator_to_array($this->body->childNodes) as $node) {
            if ($node instanceof Text && trim($node->textContent) !== '') {
                $p = $this->doc->createElement('p');
                $node->replaceWith($p);
                $p->append($node);
            }
        }

        // Bare inline runs (text + <strong>, <a> …) directly in body → merge into the previous paragraph.
        $inline = ['A', 'STRONG', 'B', 'EM', 'I', 'CODE', 'BR', 'SMALL', 'SUP', 'SUB'];

        foreach (iterator_to_array($this->body->childNodes) as $node) {
            if ($node instanceof Element && in_array($node->tagName, $inline, true) && $node->querySelector('img, h1, h2, h3, h4, h5, h6') === null) {
                $prev = $node->previousElementSibling;
                if ($prev && $prev->tagName === 'P') {
                    $prev->append(' ', $node);
                } else {
                    $p = $this->doc->createElement('p');
                    $node->replaceWith($p);
                    $p->append($node);
                }
            }
        }
    }

    private function normalizeWhitespace(Node $node): void
    {
        foreach (iterator_to_array($node->childNodes) as $child) {
            if ($child instanceof Text) {
                $child->data = preg_replace('/\s+/u', ' ', str_replace("\u{00A0}", ' ', $child->data)) ?? $child->data;
            } elseif ($child instanceof Element && ! in_array($child->tagName, ['PRE', 'CODE'], true)) {
                $this->normalizeWhitespace($child);
            }
        }

        if ($node instanceof Element && preg_match('/^(P|H[1-6]|LI|TD|TH)$/', $node->tagName)) {
            $this->trimEdges($node);
        }
    }

    private function trimEdges(Element $el): void
    {
        if ($el->firstChild instanceof Text) {
            $el->firstChild->data = ltrim($el->firstChild->data);
        }
        if ($el->lastChild instanceof Text) {
            $el->lastChild->data = rtrim($el->lastChild->data);
        }
    }

    /** Share bar, by-line, contact-form captions, shortcodes, previous/next links, "book a call" anchors. */
    private function removeFurniture(): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll('h1, h2, h3, h4, h5, h6, p')) as $el) {
            $text = strtolower($this->text($el));

            if (in_array($text, ['share this article', 'get in touch with us', 'submitting the form below will ensure a prompt response from us.'], true)
                || preg_match('/^\[[a-z0-9_ =":-]+\]$/', $text)
                || ($el->tagName === 'P' && $el->querySelector('a[rel="author"]'))) {
                $el->remove();
            }
        }

        foreach (iterator_to_array($this->body->querySelectorAll('a[rel="prev"], a[rel="next"], a[href^="#inquire"], a[href^="#contact"], a[href^="skype:"]')) as $a) {
            $a->remove();
        }
    }

    /** Everything from the author box down (author bio, social links, related posts) is site furniture. */
    private function cutAtAuthorBox(): void
    {
        $start = null;

        foreach ($this->body->querySelectorAll('img') as $img) {
            if (str_contains((string) $img->getAttribute('src'), 'bhavik-sir')) {
                $start = $img;
                break;
            }
        }

        $start ??= $this->findHeading(['about author', 'related posts', 'related q&a']);

        if ($start) {
            $this->removeFrom($this->topLevel($start));
        }
    }

    private function caseStudy(CleanedContent $result): void
    {
        // h6 = project name, first h3 = one-line summary.
        if (($h6 = $this->body->querySelector('h6')) !== null) {
            $result->client = $this->text($h6);
            $h6->remove();
        }

        $first = $this->body->firstElementChild;
        if ($first && $first->tagName === 'H3' && ! in_array(strtolower($this->text($first)), self::FACT_LABELS, true)) {
            $result->subtitle = $this->text($first);
            $first->remove();
        }

        foreach (iterator_to_array($this->body->querySelectorAll('h3')) as $h3) {
            $label = strtolower($this->text($h3));
            $value = $h3->nextElementSibling;

            if (in_array($label, self::FACT_LABELS, true) && $value && $value->tagName === 'P') {
                $result->facts[] = ['label' => ucfirst($label), 'value' => $this->text($value)];
                $value->remove();
                $h3->remove();
            }
        }

        // The "Key Phases" block (planning / design / deployment) is identical on all 48 case studies.
        if (($phases = $this->findHeading(['key phases'])) !== null) {
            $this->removeUntil($phases, fn (Element $el): bool => strtolower($this->text($el)) === 'see what we solved' || $el->tagName === 'H2');
        }

        foreach (iterator_to_array($this->body->querySelectorAll('h4')) as $h4) {
            if (in_array(strtolower($this->text($h4)), self::EYEBROWS, true)) {
                $h4->remove();
            }
        }

        if (($stack = $this->findHeading(['technology stack'])) !== null) {
            for ($el = $stack->nextElementSibling; $el && $el->tagName !== 'H2'; $el = $next) {
                $next = $el->nextElementSibling;
                if ($el->tagName === 'H3') {
                    $result->technologies[] = $this->text($el);
                    $el->remove();
                }
            }
        }

        if (($cta = $this->findHeading(['ready to start your project'])) !== null) {
            $this->removeFrom($this->topLevel($cta));
        }

        // The first large screenshot is the case study's hero image.
        foreach ($this->body->querySelectorAll('img') as $img) {
            if ((int) $img->getAttribute('width') >= 600) {
                $result->heroImageUrl = (string) $img->getAttribute('src');
                $img->remove();
                break;
            }
        }
    }

    private function removeBoilerplateSections(): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll('h2')) as $h2) {
            if ($h2->parentNode !== null && in_array(strtolower($this->text($h2)), self::BOILERPLATE_SECTIONS, true)) {
                $this->removeUntil($this->topLevel($h2), fn (Element $el): bool => $el->tagName === 'H2' && ! in_array(strtolower($this->text($el)), self::BOILERPLATE_SECTIONS, true));
            }
        }
    }

    /**
     * FAQ section (h2 "FAQs" / "Frequently Asked Questions…" followed by h3 questions) → FAQ items.
     *
     * @return array{title: string, items: list<array{question: string, answer: string}>}|array{}
     */
    private function extractFaq(): array
    {
        $heading = null;

        foreach ($this->body->querySelectorAll('h2') as $h2) {
            if (preg_match('/^(faqs?|frequently asked questions)\b/i', $this->text($h2))) {
                $heading = $h2;
                break;
            }
        }

        if ($heading === null || $heading->parentNode !== $this->body) {
            return [];
        }

        $items = [];
        $nodes = [];

        for ($el = $heading->nextElementSibling; $el && $el->tagName !== 'H2'; $el = $el->nextElementSibling) {
            $nodes[] = $el;
            if (preg_match('/^H[3-6]$/', $el->tagName)) {
                $items[] = ['question' => $this->text($el), 'answer' => ''];
            } elseif ($items !== []) {
                $items[array_key_last($items)]['answer'] = trim($items[array_key_last($items)]['answer']."\n\n".$this->plainText($el));
            }
        }

        $items = array_values(array_filter($items, fn (array $item): bool => $item['question'] !== '' && $item['answer'] !== ''));

        if ($items === []) {
            return [];
        }

        $title = $this->text($heading);
        $heading->remove();
        foreach ($nodes as $node) {
            $node->remove();
        }

        return ['title' => $title, 'items' => $items];
    }

    /** Answer text for the FAQ block: paragraphs separated by blank lines, list items as "• " lines. */
    private function plainText(Element $el): string
    {
        if (in_array($el->tagName, ['UL', 'OL'], true)) {
            return implode("\n", array_map(fn (Element $li): string => '• '.$this->text($li), iterator_to_array($el->querySelectorAll('li'))));
        }

        return $this->text($el);
    }

    /** The featured image is shown by the page template, so its copy at the top of the body goes. */
    private function removeLeadingImage(string $featuredUrl): void
    {
        $key = $this->imageKey($featuredUrl);
        $checked = 0;

        foreach (iterator_to_array($this->body->querySelectorAll('img')) as $img) {
            if ($this->imageKey((string) $img->getAttribute('src')) === $key) {
                $img->remove();

                return;
            }

            if (++$checked >= 3) {
                return;
            }
        }
    }

    private function imageKey(string $url): string
    {
        return preg_replace('/(-\d+x\d+|-scaled)(?=\.[a-z0-9]+$)/i', '', strtok($url, '?') ?: $url) ?? $url;
    }

    /** Page-builder icons, badges and dividers: the old editors marked them decorative with an empty alt. */
    private function removeDecorativeImages(): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll('img')) as $img) {
            if (trim((string) $img->getAttribute('alt')) === '') {
                $img->remove();
            }
        }
    }

    /**
     * Four or more images in a row (client logo walls) become one paragraph: the prose styles
     * show a paragraph of several images as a compact row of logos.
     */
    private function groupImageRuns(): void
    {
        $run = [];
        $flush = function () use (&$run): void {
            if (count($run) >= 4) {
                $row = $this->doc->createElement('p');
                $run[0]->before($row);
                foreach ($run as $p) {
                    $row->append(...iterator_to_array($p->childNodes));
                    $p->remove();
                }
            }
            $run = [];
        };

        foreach (iterator_to_array($this->body->children) as $el) {
            $onlyImage = $el->tagName === 'P' && $el->querySelectorAll('img')->length === 1 && trim($el->textContent) === '';
            if ($onlyImage) {
                $run[] = $el;
            } else {
                $flush();
            }
        }
        $flush();
    }

    /**
     * @param  callable(string, string): ?array{src: string, srcset: ?string, width: ?int, height: ?int, alt: string}  $resolve
     */
    private function rewriteImages(callable $resolve): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll('img')) as $img) {
            $image = $resolve((string) $img->getAttribute('src'), trim((string) $img->getAttribute('alt')));

            if ($image === null) {
                $img->remove();

                continue;
            }

            foreach (iterator_to_array($img->attributes) as $attribute) {
                $img->removeAttribute($attribute->name);
            }

            $img->setAttribute('src', $image['src']);
            if ($image['srcset']) {
                $img->setAttribute('srcset', $image['srcset']);
                $img->setAttribute('sizes', '(min-width: 1024px) 760px, 100vw');
            }
            $img->setAttribute('alt', $image['alt']);
            if ($image['width'] && $image['height']) {
                $img->setAttribute('width', (string) $image['width']);
                $img->setAttribute('height', (string) $image['height']);
            }
            $img->setAttribute('loading', 'lazy');
            $img->setAttribute('decoding', 'async');

            // An image alone in body is wrapped in a paragraph so the prose styles space it like text.
            if ($img->parentNode === $this->body) {
                $p = $this->doc->createElement('p');
                $img->replaceWith($p);
                $p->append($img);
            }
        }
    }

    /**
     * @param  callable(string): ?string  $resolve
     */
    private function rewriteLinks(callable $resolve): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll('a')) as $a) {
            $href = trim((string) $a->getAttribute('href'));
            $new = $href === '' || str_starts_with($href, '#') ? null : $resolve($href);

            if ($new === null) {
                $this->unwrap($a);

                continue;
            }

            foreach (iterator_to_array($a->attributes) as $attribute) {
                $a->removeAttribute($attribute->name);
            }
            $a->setAttribute('href', $new);
        }
    }

    /** Empty paragraphs and headings, and runs of <br>. */
    private function removeEmpty(): void
    {
        foreach (iterator_to_array($this->body->querySelectorAll('p, h2, h3, h4, h5, h6, li, ul, ol, strong, em, b, i')) as $el) {
            if (trim($el->textContent) === '' && $el->querySelector('img') === null) {
                $el->remove();
            }
        }
    }

    /**
     * Page builders picked heading tags for their looks (h2 followed by h4, h5 …). Screen-reader
     * users navigate by heading level, so levels may only go one step deeper at a time. The page
     * template supplies the h1, so the body starts at h2. Wording is untouched.
     */
    private function normalizeHeadingLevels(): void
    {
        $previous = 1;

        foreach (iterator_to_array($this->body->querySelectorAll('h1, h2, h3, h4, h5, h6')) as $heading) {
            $level = max(2, min((int) $heading->tagName[1], $previous + 1));

            if ($level !== (int) $heading->tagName[1]) {
                $replacement = $this->doc->createElement('h'.$level);
                $replacement->append(...iterator_to_array($heading->childNodes));
                $heading->replaceWith($replacement);
            }

            $previous = $level;
        }
    }

    private function firstParagraph(): ?string
    {
        foreach ($this->body->querySelectorAll('p') as $p) {
            $text = $this->text($p);
            if (mb_strlen($text) >= 60) {
                return Str::limit($text, 300);
            }
        }

        return null;
    }

    /**
     * @param  list<string>  $texts  lower-case heading texts
     */
    private function findHeading(array $texts): ?Element
    {
        foreach ($this->body->querySelectorAll('h1, h2, h3, h4, h5, h6') as $h) {
            if (in_array(strtolower($this->text($h)), $texts, true)) {
                return $h;
            }
        }

        return null;
    }

    private function topLevel(Element $el): Element
    {
        while ($el->parentElement && $el->parentElement !== $this->body) {
            $el = $el->parentElement;
        }

        return $el;
    }

    private function removeFrom(Element $el): void
    {
        while ($el->nextSibling) {
            $el->nextSibling->parentNode?->removeChild($el->nextSibling);
        }
        $el->remove();
    }

    /**
     * Removes $start and its following siblings up to (not including) the first that matches $stop.
     *
     * @param  callable(Element): bool  $stop
     */
    private function removeUntil(Element $start, callable $stop): void
    {
        $el = $start->nextElementSibling;
        $start->remove();

        while ($el && ! $stop($el)) {
            $next = $el->nextElementSibling;
            // Text nodes between elements go too.
            while ($el->previousSibling instanceof Text) {
                $el->previousSibling->remove();
            }
            $el->remove();
            $el = $next;
        }
    }

    private function text(Element $el): string
    {
        return trim(preg_replace('/\s+/u', ' ', str_replace("\u{00A0}", ' ', $el->textContent)) ?? '');
    }
}
