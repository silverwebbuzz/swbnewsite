<?php

use App\Support\ContentChecksum;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Owner decision, 31 December 2026: email is the only contact on the site.
 *
 * Takes the phone numbers, WhatsApp links and the separate careers address out of stored settings, forms and pages, including pages
 * edited in the admin. Only those entries change. A generated page nobody had edited gets a new
 * checksum, so cms:uae-pages --refresh and cms:it-pages still recognise it as unedited.
 */
return new class extends Migration
{
    private const EMAIL = 'info@silverwebbuzz.com';

    private const TEXT = [
        'hr@silverwebbuzz.com' => self::EMAIL,
        'Email HR' => 'Email us',
        'Phone or WhatsApp' => 'Phone',
        'by phone, video or WhatsApp.' => 'by phone or video.',
        ' Call, video or WhatsApp, from anywhere in the world.' => ' We can meet online, from anywhere in the world.',
        'Call, email, WhatsApp or use the form below.' => 'Email us or use the form below.',
        'Email info@silverwebbuzz.com or message us on WhatsApp.' => 'Email info@silverwebbuzz.com.',
        'If you email, call or message us on WhatsApp, we keep' => 'If you email us or ask us for a call, we keep',
        'such as WhatsApp and our social media profiles' => 'such as our social media profiles',
        'We call you by phone or on WhatsApp. ' => 'We confirm the time by email, then call you. ',
        'by email or WhatsApp with the exact time' => 'by email with the exact time',
        'by email or WhatsApp before we call' => 'by email before we call',
        'Can I talk on WhatsApp instead?' => 'Can I write instead of talking?',
        'Yes. Choose a WhatsApp call in the form, or send us a message at any time.' => 'Yes. Email info@silverwebbuzz.com at any time and we reply in writing.',
    ];

    public function up(): void
    {
        DB::table('settings')->whereIn('key', ['phones', 'whatsapp'])->delete();
        Cache::forget('settings.all'); // Setting::allValues()

        foreach (DB::table('forms')->get(['id', 'fields']) as $form) {
            $fields = json_decode($form->fields, true) ?? [];
            $updated = [];

            foreach ($fields as $field) {
                if (($field['name'] ?? null) === 'call_method') {
                    continue;
                }
                if (($field['label'] ?? null) === 'Phone or WhatsApp') {
                    $field['label'] = 'Phone';
                }
                $updated[] = $field;
            }

            if ($updated !== $fields) {
                DB::table('forms')->where('id', $form->id)->update(['fields' => json_encode($updated), 'updated_at' => now()]);
            }
        }

        foreach (DB::table('pages')->get(['id', 'title', 'excerpt', 'seo', 'kind', 'blocks', 'legacy']) as $page) {
            $blocks = json_decode($page->blocks ?? '[]', true) ?? [];
            $updated = $this->clean($blocks);

            if ($updated === $blocks) {
                continue;
            }

            $change = ['blocks' => json_encode($updated), 'updated_at' => now()];
            $legacy = json_decode($page->legacy ?? 'null', true);
            $content = ['title' => $page->title, 'seo' => json_decode($page->seo ?? 'null', true)];

            if (($legacy['source'] ?? null) === 'uae-pages') {
                $content += ['excerpt' => $page->excerpt, 'kind' => $page->kind];
            }

            if (isset($legacy['checksum']) && $legacy['checksum'] === ContentChecksum::make([...$content, 'blocks' => $blocks])) {
                $legacy['checksum'] = ContentChecksum::make([...$content, 'blocks' => $updated]);
                $change['legacy'] = json_encode($legacy);
            }

            DB::table('pages')->where('id', $page->id)->update($change);
        }
    }

    /**
     * Not reversible: the numbers are removed on purpose.
     */
    public function down(): void {}

    /**
     * Contact rows with a number are dropped, "WhatsApp us" buttons become "Email us", and the
     * sentences that mention calling or WhatsApp are reworded.
     */
    private function clean(mixed $value): mixed
    {
        if (is_string($value)) {
            return strtr($value, self::TEXT);
        }

        if (! is_array($value)) {
            return $value;
        }

        $list = array_is_list($value);
        $result = [];

        foreach ($value as $key => $item) {
            // A line that is only a labelled number, or the separate careers address beside the main one.
            if ($list && is_string($item) && preg_match('~^((India|USA): \+[\d\s()-]+|Careers: hr@\S+)$~', $item) === 1) {
                continue;
            }
            if (is_array($item) && ($item['value'] ?? null) === 'hr@silverwebbuzz.com') {
                continue;
            }
            if (is_array($item) && is_string($item['href'] ?? null) && preg_match('~^(tel:|https://wa\.me/)~', $item['href']) === 1) {
                if (isset($item['value'])) {
                    continue;
                }
                $item = [...array_diff_key($item, ['external' => true]), 'label' => 'Email us', 'href' => 'mailto:'.self::EMAIL];
            }
            $result[$key] = $this->clean($item);
        }

        return $list ? array_values($result) : $result;
    }
};
