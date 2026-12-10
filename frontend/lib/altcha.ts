/**
 * Browser side of the self-hosted proof-of-work spam check (ALTCHA protocol).
 * Finds the number n where SHA-256(salt + n) equals the challenge. Takes about a second;
 * we start as soon as someone focuses the form, so it is usually done before they press Send.
 */
import { sha256Hex } from '@/lib/sha256';

type Challenge = { algorithm: 'SHA-256'; challenge: string; maxnumber: number; salt: string; signature: string };

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

export async function solveAltcha(): Promise<string> {
  const res = await fetch('/api/v1/altcha', { headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (!res.ok) throw new Error(`altcha ${res.status}`);
  const c = (await res.json()) as Challenge;
  const encoder = new TextEncoder();
  const subtle = globalThis.crypto?.subtle;
  for (let n = 0; n <= c.maxnumber; n++) {
    const hash = subtle ? toHex(await subtle.digest('SHA-256', encoder.encode(c.salt + n))) : sha256Hex(c.salt + n);
    if (hash === c.challenge) {
      return btoa(JSON.stringify({ algorithm: c.algorithm, challenge: c.challenge, number: n, salt: c.salt, signature: c.signature }));
    }
    // Without Web Crypto the loop is synchronous: yield now and then so the page stays responsive.
    if (!subtle && n % 2000 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  throw new Error('altcha: no solution');
}
