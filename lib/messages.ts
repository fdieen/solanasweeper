// Gedeelde, gebruiker-zichtbare meldingen (UI-copy). Bewust los van de tx-logica.

/**
 * Rustige melding wanneer de wallet te weinig SOL heeft voor de netwerk-fee
 * (balance < de meegegeven drempel — MIN_SOL_FOR_CLOSE of MIN_SOL_FOR_SWAP, zie
 * lib/funMode.ts) op het moment van sweepen. Wordt in FunMode en ProMode
 * conditioneel getoond via {noticeMsg && ...}. Het bedrag wordt uit de drempel
 * afgeleid en als SOL getoond (punt als decimaalteken).
 */
export function lowGasNotice(minLamports: number): string {
  const sol = String(minLamports / 1_000_000_000); // 0.0005 / 0.003, zonder afrondfouten
  return `Your wallet needs a small amount of SOL to cover the network fee (~${sol}). Add a little SOL and try again.`;
}

/**
 * Pro Mode in Fee Payer mode: de lege accounts gaan wél door (die sponsoren we), een
 * Jupiter-swap niet. Een swap staat niet op de allowlist van /api/sponsor en kan er ook
 * niet op: hij raakt externe programma's en routes die wij niet kunnen beoordelen, en de
 * opbrengst is geen rent die de transactie zelf kan terugbetalen.
 */
export const SPONSOR_NO_SWAP_NOTICE =
  'Swapping dust needs a little SOL for network fees. Your empty accounts can still be closed.';

/** Idem voor burns: een Burn-instructie staat niet op de allowlist van /api/sponsor. */
export const SPONSOR_NO_BURN_NOTICE =
  'Burning tokens needs a little SOL for network fees too.';
