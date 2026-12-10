<?php

namespace Tests\Feature;

use App\Enums\LeadStatus;
use App\Mail\LeadReceived;
use App\Models\Form;
use App\Models\Lead;
use App\Support\Altcha;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class FormSubmissionTest extends TestCase
{
    use RefreshDatabase;

    private Form $form;

    protected function setUp(): void
    {
        parent::setUp();

        config(['cms.altcha.max_number' => 200]);
        Mail::fake();
        $this->form = Form::factory()->create(['key' => 'contact', 'notify_email' => 'team@example.com']);
    }

    /**
     * Solves a challenge the way the browser does.
     */
    private function solveAltcha(): string
    {
        $c = app(Altcha::class)->createChallenge();

        foreach (range(0, $c['maxnumber']) as $n) {
            if (hash('sha256', $c['salt'].$n) === $c['challenge']) {
                return base64_encode(json_encode([...array_intersect_key($c, array_flip(['algorithm', 'challenge', 'salt', 'signature'])), 'number' => $n]));
            }
        }

        $this->fail('Challenge could not be solved.');
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return [
            'name' => 'Asha Patel',
            'email' => 'asha@example.com',
            'service' => 'UAE company setup',
            'message' => 'I want to open a free zone company.',
            'altcha' => $this->solveAltcha(),
            'page_url' => 'https://www.silverwebbuzz.com/',
            'utm' => ['source' => 'google'],
            ...$overrides,
        ];
    }

    public function test_valid_submission_creates_a_lead_and_emails_the_team(): void
    {
        $this->postJson('/api/v1/forms/contact', $this->payload())->assertCreated();

        $lead = Lead::sole();
        $this->assertSame('Asha Patel', $lead->name);
        $this->assertSame(LeadStatus::New, $lead->status);
        $this->assertSame(['source' => 'google'], $lead->utm);
        $this->assertNotNull($lead->ip_hash);
        Mail::assertQueued(LeadReceived::class, fn (LeadReceived $mail): bool => $mail->hasTo('team@example.com') && $mail->hasReplyTo('asha@example.com'));
    }

    public function test_fields_are_validated_against_the_form_definition(): void
    {
        $this->postJson('/api/v1/forms/contact', $this->payload(['email' => 'not-an-email', 'service' => 'Hacking']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'service']);

        $this->assertDatabaseCount('leads', 0);
    }

    public function test_submission_without_a_valid_proof_of_work_is_rejected(): void
    {
        $this->postJson('/api/v1/forms/contact', $this->payload(['altcha' => base64_encode('{"algorithm":"SHA-256"}')]))
            ->assertUnprocessable()->assertJsonValidationErrors('altcha');
        $this->postJson('/api/v1/forms/contact', $this->payload(['altcha' => null]))
            ->assertUnprocessable()->assertJsonValidationErrors('altcha');
    }

    public function test_a_proof_of_work_answer_cannot_be_reused(): void
    {
        $altcha = $this->solveAltcha();

        $this->postJson('/api/v1/forms/contact', $this->payload(['altcha' => $altcha]))->assertCreated();
        $this->postJson('/api/v1/forms/contact', $this->payload(['altcha' => $altcha]))->assertUnprocessable();
    }

    public function test_honeypot_submissions_are_kept_as_spam_without_an_email(): void
    {
        $this->postJson('/api/v1/forms/contact', $this->payload(['company_website' => 'http://spam.example']))->assertCreated();

        $this->assertSame(LeadStatus::Spam, Lead::sole()->status);
        Mail::assertNothingQueued();
    }

    public function test_unknown_and_inactive_forms_return_404(): void
    {
        $this->postJson('/api/v1/forms/nope', $this->payload())->assertNotFound();

        $this->form->update(['is_active' => false]);
        $this->postJson('/api/v1/forms/contact', $this->payload())->assertNotFound();
    }

    public function test_submissions_are_rate_limited(): void
    {
        foreach (range(1, 5) as $i) {
            $this->postJson('/api/v1/forms/contact', $this->payload(['message' => "Try {$i}"]))->assertCreated();
        }

        $this->postJson('/api/v1/forms/contact', $this->payload())->assertTooManyRequests();
    }
}
