<?php

return [

    /*
    | Require every admin user to set up app-based 2FA (TOTP) before using the panel.
    | Keep true in production. Can be turned off locally via ADMIN_REQUIRE_MFA=false.
    */
    'admin_require_mfa' => env('ADMIN_REQUIRE_MFA', true),

    /*
    | Next.js front end: used for draft previews and on-demand ISR revalidation.
    */
    'frontend_url' => env('FRONTEND_URL', 'http://silverwebbuzz.test:8090'),
    'frontend_revalidate_secret' => env('FRONTEND_REVALIDATE_SECRET'),

    /*
    | Where Laravel reaches the Next.js server directly (not through nginx) to revalidate pages.
    */
    'frontend_internal_url' => env('FRONTEND_INTERNAL_URL', 'http://frontend:3000'),

    /*
    | IndexNow: on publish, changed URLs are sent to search engines that support it.
    | Off unless INDEXNOW_KEY is set (production only). The key is served at /indexnow.txt.
    */
    'indexnow' => [
        'key' => env('INDEXNOW_KEY'),
        'site_url' => env('SITE_URL', 'https://www.silverwebbuzz.com'),
        'endpoint' => env('INDEXNOW_ENDPOINT', 'https://api.indexnow.org/indexnow'),
    ],

    /*
    | Lead notifications go here when a form has no address of its own.
    */
    'lead_notify_email' => env('LEAD_NOTIFY_EMAIL', 'info@silverwebbuzz.com'),

    /*
    | Proof-of-work spam check on public forms (ALTCHA protocol, self-hosted).
    | max_number sets the work: about 0.5-1.5 s on a phone at 50,000.
    */
    'altcha' => [
        'enabled' => env('ALTCHA_ENABLED', true),
        'max_number' => (int) env('ALTCHA_MAX_NUMBER', 50000),
        'ttl' => 1200,
    ],

    /*
    | Crawl of the old WordPress site (scripts/output, mounted read-only in Docker), read by
    | `php artisan cms:import-legacy`. legacy_host is the old site's origin, rewritten to relative links.
    */
    'import' => [
        'path' => env('CMS_IMPORT_PATH', '/var/www/import'),
        'legacy_hosts' => ['www.silverwebbuzz.com', 'silverwebbuzz.com'],
    ],

];
