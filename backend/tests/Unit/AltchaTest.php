<?php

namespace Tests\Unit;

use App\Support\Altcha;
use Tests\TestCase;

class AltchaTest extends TestCase
{
    private function solve(array $c, ?int $number = null): string
    {
        $number ??= collect(range(0, $c['maxnumber']))->first(fn (int $n): bool => hash('sha256', $c['salt'].$n) === $c['challenge']);

        return base64_encode(json_encode(['algorithm' => 'SHA-256', 'challenge' => $c['challenge'], 'salt' => $c['salt'], 'signature' => $c['signature'], 'number' => $number]));
    }

    public function test_correct_answer_passes_once(): void
    {
        config(['cms.altcha.max_number' => 100]);
        $altcha = new Altcha;
        $payload = $this->solve($altcha->createChallenge());

        $this->assertTrue($altcha->verify($payload));
        $this->assertFalse($altcha->verify($payload));
    }

    public function test_wrong_number_forged_signature_and_garbage_fail(): void
    {
        config(['cms.altcha.max_number' => 100]);
        $altcha = new Altcha;
        $c = $altcha->createChallenge();
        $correct = collect(range(0, 100))->first(fn (int $n): bool => hash('sha256', $c['salt'].$n) === $c['challenge']);

        $this->assertFalse($altcha->verify($this->solve($c, $correct + 1)));
        $this->assertFalse($altcha->verify($this->solve([...$c, 'signature' => str_repeat('0', 64)], $correct)));
        $this->assertFalse($altcha->verify('not base64 json'));
        $this->assertFalse($altcha->verify(null));
    }

    public function test_expired_challenge_fails(): void
    {
        config(['cms.altcha.max_number' => 100]);
        $altcha = new Altcha;
        $payload = $this->solve($altcha->createChallenge());

        $this->travel(21)->minutes();

        $this->assertFalse($altcha->verify($payload));
    }
}
