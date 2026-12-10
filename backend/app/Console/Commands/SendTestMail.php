<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;
use Throwable;

/**
 * Sends one plain test email through the configured mailer, so SMTP settings can be checked
 * on a new server before the first lead arrives.
 */
#[Signature('cms:mail-test {to : Address to send the test email to}')]
#[Description('Send a test email through the configured mailer (checks SMTP settings)')]
class SendTestMail extends Command
{
    public function handle(): int
    {
        $to = (string) $this->argument('to');

        if (Validator::make(['to' => $to], ['to' => ['required', 'email']])->fails()) {
            $this->components->error('Give a valid email address.');

            return self::FAILURE;
        }

        $mailer = (string) config('mail.default');
        $this->components->twoColumnDetail('Mailer', $mailer);
        $this->components->twoColumnDetail('Host', (string) config("mail.mailers.{$mailer}.host", '-').':'.config("mail.mailers.{$mailer}.port", '-'));
        $this->components->twoColumnDetail('From', (string) config('mail.from.address'));

        try {
            Mail::raw('This is a test email from '.config('app.name').'. If you can read it, outgoing email works.', function ($message) use ($to): void {
                $message->to($to)->subject(config('app.name').': test email');
            });
        } catch (Throwable $e) {
            $this->components->error('Sending failed: '.$e->getMessage());

            return self::FAILURE;
        }

        $this->components->info("Sent to {$to}. Check the inbox (and the spam folder).");

        return self::SUCCESS;
    }
}
