import type { Transaction } from '@solana/web3.js';

/** Antwoord van /api/sponsor per transactie, in dezelfde volgorde als verstuurd. */
export type SponsorResult = { signature: string } | { error: string };

/**
 * Stuurt door de gebruiker ondertekende, gesponsorde transacties naar /api/sponsor.
 * De server valideert, simuleert, tekent als feePayer mee en verstuurt. Faalt het verzoek
 * als geheel, dan krijgt elke transactie dezelfde fout terug.
 */
export async function submitSponsored(signed: Transaction[]): Promise<SponsorResult[]> {
  // btoa i.p.v. Buffer: Buffer bestaat niet gegarandeerd als global in de browser.
  const transactions = signed.map((tx) => {
    let bin = '';
    for (const b of tx.serialize({ requireAllSignatures: false, verifySignatures: false })) {
      bin += String.fromCharCode(b);
    }
    return btoa(bin);
  });
  try {
    const res = await fetch('/api/sponsor', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ transactions }),
    });
    const body = (await res.json().catch(() => ({}))) as { results?: SponsorResult[]; error?: string };
    if (!res.ok || !Array.isArray(body.results)) {
      const error = body.error ?? `http_${res.status}`;
      return signed.map(() => ({ error }));
    }
    return body.results;
  } catch {
    return signed.map(() => ({ error: 'network' }));
  }
}
