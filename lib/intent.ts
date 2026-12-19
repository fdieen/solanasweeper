/** Intentie uit de checker ("sweep it all"): na verbinden direct de juiste modus openen. Eenmalig, 10 min geldig. */
export type Intent = { mode: 'fun' | 'pro' };

export function takeIntent(): Intent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem('ss_intent');
    if (!raw) return null;
    sessionStorage.removeItem('ss_intent');
    const v = JSON.parse(raw) as { mode?: string; ts?: number };
    if (!v.ts || Date.now() - v.ts > 10 * 60_000) return null;
    return v.mode === 'pro' || v.mode === 'fun' ? { mode: v.mode } : null;
  } catch {
    return null;
  }
}
