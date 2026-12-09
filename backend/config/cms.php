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

];
