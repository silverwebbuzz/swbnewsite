<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;

/**
 * Proof-of-work spam check compatible with the open ALTCHA protocol (no third party, no cookies).
 * The browser must find the number whose SHA-256 with the salt equals the challenge; the HMAC
 * signature proves we issued it, the salt carries its expiry, and each solution works only once.
 */
class Altcha
{
    /**
     * @return array{algorithm: string, challenge: string, maxnumber: int, salt: string, signature: string}
     */
    public function createChallenge(): array
    {
        $maxNumber = (int) config('cms.altcha.max_number');
        $expires = now()->addSeconds((int) config('cms.altcha.ttl'))->timestamp;
        $salt = bin2hex(random_bytes(12)).'?expires='.$expires;
        $challenge = hash('sha256', $salt.random_int(0, $maxNumber));

        return [
            'algorithm' => 'SHA-256',
            'challenge' => $challenge,
            'maxnumber' => $maxNumber,
            'salt' => $salt,
            'signature' => $this->sign($challenge),
        ];
    }

    /**
     * Verify a base64-encoded JSON solution and burn it so it cannot be replayed.
     */
    public function verify(?string $payload): bool
    {
        $decoded = json_decode((string) base64_decode((string) $payload, true), true);

        if (! is_array($decoded)) {
            return false;
        }

        ['algorithm' => $algorithm, 'challenge' => $challenge, 'number' => $number, 'salt' => $salt, 'signature' => $signature] = $decoded + array_fill_keys(['algorithm', 'challenge', 'number', 'salt', 'signature'], null);

        if ($algorithm !== 'SHA-256' || ! is_string($challenge) || ! is_string($salt) || ! is_string($signature) || ! is_numeric($number)) {
            return false;
        }

        parse_str(explode('?', $salt, 2)[1] ?? '', $params);
        $expires = (int) ($params['expires'] ?? 0);

        if ($expires < now()->timestamp) {
            return false;
        }

        if (! hash_equals($this->sign($challenge), $signature) || ! hash_equals(hash('sha256', $salt.(int) $number), $challenge)) {
            return false;
        }

        return Cache::add('altcha:used:'.$challenge, true, max(1, $expires - now()->timestamp));
    }

    private function sign(string $challenge): string
    {
        return hash_hmac('sha256', $challenge, (string) config('app.key'));
    }
}
