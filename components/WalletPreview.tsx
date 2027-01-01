'use client';

import '@/components/appkitSetup';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppKit } from '@reown/appkit/react';
import { PublicKey } from '@solana/web3.js';
import { getProxyConnection, scanClosable } from '@/lib/solanaProxy';
import { summarize, lamportsToSol } from '@/lib/funMode';
import { scanHoldings, valuateAll } from '@/lib/holdings';
import { classifyHoldings } from '@/lib/classify';
import { isPreselectableDust, usdValueOf } from '@/lib/proMode';
import { SWAP_FEE_PERCENT } from '@/lib/pricing';
import { track } from '@/lib/analytics';
import { PREVIEW_UI_EN, fill, type PreviewUi } from '@/lib/previewUi';

/**
 * Read-only wallet-preview: plak een Solana-adres → zie hoeveel SOL er te reclaimen
 * valt uit lege token-accounts, ZONDER wallet-connectie (publiek adres = geen signature).
 *
 * NIET achter isConnected gated. Scan draait ALLEEN op knopdruk (geen useEffect-op-render)
 * om credit-drain te voorkomen. Resultaten worden per adres gecachet (debounce + minder
 * RPC-calls). De scan loopt via getProxyConnection → /api/rpc, waar de rate-limit server-side
 * zit; een strengere limiet (Upstash-TODO) is dus later toe te voegen zonder dit component te
 * wijzigen — een 429 wordt hier al netjes afgevangen.
 */

type Status = 'idle' | 'scanning' | 'done' | 'error';
type Dust = { count: number; usd: number; sol: number };
/** Eén bron van terug te halen SOL (lege accounts of surplus rent), met eigen bedrag na fee. */
type Source = { label: string; netSol: number };
type Result = {
  wallet: string; emptyCount: number; label: string; grossSol: number; netSol: number;
  /** Per bron apart, zodat de bezoeker ziet waar het bedrag vandaan komt. */
  sources: Source[];
  dust?: Dust | null;
};

// Hoogstens zoveel verschillende tokens waarderen in de preview (Jupiter-calls beperken).
const MAX_DUST_MINTS = 40;

/** Dust die Pro Mode zou verkopen: bekende waarde onder de $10-grens, met een route. */
async function scanDust(owner: PublicKey): Promise<Dust> {
  const conn = getProxyConnection();
  const holdings = (await scanHoldings(conn, owner)).filter((h) => h.amountRaw !== '0' && !h.isNft);
  const limited = holdings.slice(0, MAX_DUST_MINTS);
  const vals = await valuateAll(limited);
  const { swap } = classifyHoldings(limited, vals);
  let count = 0, usd = 0, lamports = 0;
  for (const h of swap) {
    const v = vals.get(h.mint.toBase58());
    if (!isPreselectableDust(h, v) || !v?.outLamports) continue;
    count += 1;
    usd += usdValueOf(h, v) ?? 0;
    lamports += v.outLamports;
  }
  return { count, usd, sol: lamportsToSol(lamports) };
}

/** Per bron een regel met eigen bedrag (na de rent-fee): lege accounts en surplus rent apart. */
function accountSources(found: ClosableLike[], ui: PreviewUi): Source[] {
  const excess = found.filter((a) => a.excess);
  const empty = found.filter((a) => !a.excess);
  const out: Source[] = [];
  if (empty.length > 0) out.push({
    label: fill(empty.length === 1 ? ui.emptyOne : ui.emptyMany, { n: empty.length }),
    netSol: lamportsToSol(summarize(empty).netLamports),
  });
  if (excess.length > 0) out.push({
    label: fill(excess.length === 1 ? ui.excessOne : ui.excessMany, { n: excess.length }),
    netSol: lamportsToSol(summarize(excess).netLamports),
  });
  return out;
}
type ClosableLike = Parameters<typeof summarize>[0][number];

/** Regel "N lege accounts + surplus van M" in de taal van de pagina (zelfde telling als funMode.describeAccounts). */
function accountsLabel(found: { excess?: unknown }[], ui: PreviewUi): string {
  const ex = found.filter((a) => a.excess).length;
  const em = found.length - ex;
  const parts: string[] = [];
  if (em > 0) parts.push(fill(em === 1 ? ui.emptyOne : ui.emptyMany, { n: em }));
  if (ex > 0) parts.push(fill(ex === 1 ? ui.excessOne : ui.excessMany, { n: ex }));
  return parts.join(' + ');
}

export default function WalletPreview({
  ui = PREVIEW_UI_EN,
  fallbackAction,
}: {
  ui?: PreviewUi;
  /**
   * Taalpagina's: waar de form heen gaat als iemand vóór hydratie op Enter drukt.
   * Zonder deze prop gaat dat naar /check (Engels). Met bv. '/ko' blijft de bezoeker op
   * de eigen taalpagina en start de scan na het laden vanzelf met ?wallet=.
   */
  fallbackAction?: string;
} = {}) {
  const { open } = useAppKit();
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [focused, setFocused] = useState(false);

  const scanningRef = useRef(false);
  const cacheRef = useRef<Map<string, Result>>(new Map());
  // Adres waarvoor het huidige resultaat geldt (voor gerichte invalidatie na een sweep).
  const currentAddrRef = useRef<string | null>(null);
  // Na een check die de bezoeker zelf startte het resultaat in beeld schuiven: op mobiel
  // viel het bedrag anders onder de vouwlijn en zag niemand wat de checker vond.
  const cardRef = useRef<HTMLDivElement | null>(null);
  const wantScrollRef = useRef(false);

  // Kernscan voor één adres. force=true slaat de cache over (verse RPC-state).
  const runScan = useCallback(async (owner: PublicKey, force = false) => {
    const key = owner.toBase58();
    if (!force) {
      const cached = cacheRef.current.get(key);
      if (cached) {
        setResult(cached);
        currentAddrRef.current = key;
        setStatus('done');
        return; // cache-hit → geen RPC-call
      }
    }
    if (scanningRef.current) return; // debounce: negeer overlappende scans
    scanningRef.current = true;
    setStatus('scanning');
    setErrorMsg('');
    try {
      const conn = getProxyConnection();
      const found = await scanClosable(conn, owner);
      const sum = summarize(found);
      const res: Result = {
        wallet: key,
        emptyCount: sum.count,
        label: accountsLabel(found, ui),
        grossSol: lamportsToSol(sum.grossLamports),
        netSol: lamportsToSol(sum.netLamports),
        sources: accountSources(found, ui),
      };
      cacheRef.current.set(key, res);
      setResult(res);
      currentAddrRef.current = key;
      setStatus('done');
      // Dust-waarde los ophalen: de rent staat er meteen, de dust volgt.
      scanDust(owner)
        .then((dust) => {
          const full = { ...res, dust };
          cacheRef.current.set(key, full);
          if (currentAddrRef.current === key) setResult(full);
          track('preview_checked', { empty: res.emptyCount, dust_tokens: dust.count });
        })
        .catch(() => {
          const full = { ...res, dust: null };
          if (currentAddrRef.current === key) setResult(full);
          track('preview_checked', { empty: res.emptyCount, dust_tokens: -1 });
        });
    } catch (e) {
      const msg = String((e as { message?: string })?.message ?? e);
      // 429 / rate limit (nu of straks via Upstash) → rustige, aparte melding.
      setErrorMsg(/429|rate.?limit/i.test(msg) ? ui.errBusy : ui.errNetwork);
      setStatus('error');
    } finally {
      scanningRef.current = false;
    }
  }, [ui]);

  // Form-fallback op een taalpagina: ?wallet=<adres> → dat adres invullen en scannen.
  // Alleen als de bezoeker zelf de form verstuurde (de parameter komt nergens anders vandaan),
  // dus geen scan-op-render voor gewone bezoekers.
  useEffect(() => {
    if (!fallbackAction || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('wallet') ?? '').trim();
    if (!raw) return;
    params.delete('wallet');
    params.delete('mine');
    const rest = params.toString();
    try {
      window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash);
    } catch { /* oude browsers */ }
    // In een microtask: de effect-body zelf zet geen state (react-hooks/set-state-in-effect).
    queueMicrotask(() => {
      setInput(raw);
      let owner: PublicKey;
      try {
        owner = new PublicKey(raw);
      } catch {
        setStatus('error');
        setErrorMsg(ui.errInvalid);
        return;
      }
      wantScrollRef.current = true;
      runScan(owner);
    });
    // Eén keer bij het laden.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCheck() {
    const raw = input.trim();
    if (!raw) {
      setStatus('error');
      setErrorMsg(ui.errEmpty);
      return;
    }
    // Validatie: PublicKey gooit bij ongeldige base58/lengte.
    let owner: PublicKey;
    try {
      owner = new PublicKey(raw);
    } catch {
      setStatus('error');
      setErrorMsg(ui.errInvalid);
      return;
    }
    wantScrollRef.current = true;
    runScan(owner);
  }

  useEffect(() => {
    if (status !== 'done' || !result || !wantScrollRef.current) return;
    // Eerst komt de rent binnen, daarna de dust (kaart groeit): bij beide in beeld houden,
    // en stoppen zodra de dust er is (of definitief niet te prijzen).
    if (result.dust !== undefined) wantScrollRef.current = false;
    const el = cardRef.current;
    if (!el) return;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      try { el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); } catch { /* oude browsers */ }
    });
  }, [status, result]);

  // Na een bevestigde sweep (event uit FunMode): de cache voor dat adres invalideren,
  // en als deze kaart datzelfde adres toont → verse scan zodat 't naar 0 gaat.
  useEffect(() => {
    function onSwept(e: Event) {
      const addr = (e as CustomEvent<{ address?: string }>).detail?.address;
      if (!addr) return;
      cacheRef.current.delete(addr);
      if (currentAddrRef.current === addr) {
        try { runScan(new PublicKey(addr), true); } catch { /* ongeldig adres — negeren */ }
      }
    }
    window.addEventListener('sweep-confirmed', onSwept);
    return () => window.removeEventListener('sweep-confirmed', onSwept);
  }, [runScan]);

  const scanning = status === 'scanning';

  return (
    <div ref={cardRef} style={card}>
      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'rgba(255,255,255,0.75)', lineHeight: 1.25 }}>
        {ui.title}
      </div>
      <div style={{ fontSize: '0.74rem', fontWeight: 400, color: 'rgba(255,255,255,0.52)', marginTop: '1px', marginBottom: '10px' }}>
        {ui.subtitle}
      </div>
      <p style={{ margin: '0 0 12px', fontSize: '0.76rem', color: 'rgba(255,255,255,0.6)' }}>
        {ui.intro}
      </p>

      <form
        action={fallbackAction ?? '/check'}
        method="get"
        onSubmit={(e) => { e.preventDefault(); handleCheck(); }}
        style={{ display: 'flex', gap: '8px' }}
      >
        {/* Vóór hydratie: /check weet zo dat het de eigen wallet is → sweep-knop bovenaan. */}
        <input type="hidden" name="mine" value="1" />
        <input
          aria-label="Solana wallet address"
          name="wallet"
          className="wp-addr"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={ui.placeholder}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          style={{
            flex: 1, minWidth: 0,
            fontFamily: 'General Sans, sans-serif', fontSize: '0.85rem',
            color: '#fff',
            background: 'rgba(0,0,0,0.28)',
            border: `1px solid ${focused ? 'rgba(20,241,149,0.55)' : 'rgba(255,255,255,0.14)'}`,
            borderRadius: '12px', padding: '11px 14px', outline: 'none',
            transition: 'border-color 0.15s ease',
          }}
        />
        <button
          type="submit"
          disabled={scanning}
          style={{
            flexShrink: 0,
            fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.85rem',
            background: 'linear-gradient(135deg, #14F195 0%, #9945FF 150%)', color: '#05140d',
            border: 'none', borderRadius: '12px', padding: '11px 18px',
            cursor: scanning ? 'wait' : 'pointer',
            opacity: scanning ? 0.6 : 1,
            transition: 'opacity 0.15s ease',
          }}
        >
          {scanning ? '…' : ui.check}
        </button>
      </form>

      {status === 'error' && (
        <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: 'rgba(255,150,150,0.85)' }}>{errorMsg}</p>
      )}

      {/* Alleen Engels: de meervoudige check heeft (nog) geen vertaling. */}
      {ui === PREVIEW_UI_EN && status === 'idle' && (
        <a href="/check-multiple-wallets" style={{ display: 'inline-block', marginTop: 10, fontSize: '0.76rem', color: 'rgba(255,255,255,0.6)', textDecoration: 'underline' }}>
          Several wallets? Check up to 25 at once
        </a>
      )}

      {scanning && (
        <p style={{ margin: '12px 0 0', fontSize: '0.82rem', color: 'rgba(255,255,255,0.6)' }}>{ui.scanning}</p>
      )}

      {status === 'done' && result && (() => {
        const dust = result.dust;
        const dustSol = dust ? dust.sol * (1 - SWAP_FEE_PERCENT / 100) : 0;
        const totalKeep = result.netSol + dustSol;
        const nothing = result.emptyCount === 0 && !!dust && dust.count === 0;
        if (nothing) {
          return (
            <p style={{ margin: '14px 0 0', fontSize: '0.9rem', color: 'rgba(255,255,255,0.7)' }}>
              {ui.clean}
            </p>
          );
        }
        return (
          <div style={{ marginTop: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 700, color: '#14F195', lineHeight: 1 }}>
                {totalKeep.toFixed(4)}
              </span>
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>SOL</span>
              <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)' }}>{ui.youGetBack}</span>
            </div>
            {result.emptyCount > 0 && (result.sources ?? [{ label: result.label, netSol: result.netSol }]).map((src) => (
              <Line key={src.label} label={src.label}
                value={`${src.netSol.toFixed(4)} SOL`} note={ui.afterRentFee} />
            ))}
            {dust === undefined && <Line label={ui.dustLabel} value={ui.dustChecking} />}
            {dust && dust.count > 0 && (
              <Line label={fill(dust.count === 1 ? ui.dustOne : ui.dustMany, { n: dust.count, usd: dust.usd < 0.01 ? '<$0.01' : '~$' + dust.usd.toFixed(2) })}
                value={`${dustSol.toFixed(4)} SOL`} note={fill(ui.afterSwapFee, { p: SWAP_FEE_PERCENT })} />
            )}
            {dust === null && <Line label={ui.dustLabel} value={ui.dustUnpriced} />}

            <button
              onClick={() => {
                const hasDust = !!dust && dust.count > 0;
                track('preview_connect_click', { has_dust: hasDust });
                // Intentie doorgeven: na verbinden meteen de juiste modus + bevestigingsscherm.
                try { sessionStorage.setItem('ss_intent', JSON.stringify({ mode: hasDust ? 'pro' : 'fun', ts: Date.now() })); } catch { /* geblokkeerd */ }
                open({ view: 'Connect' });
              }}
              style={{
                marginTop: '14px', width: '100%',
                fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.9rem',
                background: 'linear-gradient(135deg, #14F195 0%, #9945FF 140%)',
                color: '#05140d', border: 'none', borderRadius: '999px',
                padding: '12px 20px', cursor: 'pointer',
              }}
            >
              {dust && dust.count > 0 ? ui.ctaAll : ui.ctaReclaim}
            </button>
            {/* Vertrouwen direct onder de CTA: de drie zorgen die mensen laten afhaken. */}
            <a
              href="/safety"
              onClick={() => track('trust_line_click', {})}
              style={{ display: 'block', marginTop: 8, padding: '4px 0', textAlign: 'center', fontSize: '0.74rem', color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}
            >
              {ui.trust} <span style={{ textDecoration: 'underline' }}>{ui.trustLink}</span>
            </a>
            <a
              href={`/check/${result.wallet}`}
              onClick={() => track('graveyard_open', {})}
              style={{ display: 'block', marginTop: 10, textAlign: 'center', fontSize: '0.82rem', color: '#14F195', textDecoration: 'none' }}
            >
              {ui.card}
            </a>
            <p style={{ margin: '8px 0 0', fontSize: '0.72rem', color: 'rgba(255,255,255,0.6)', textAlign: 'center' }}>
              {ui.estimate}
            </p>
          </div>
        );
      })()}
    </div>
  );
}

function Line({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.8rem', color: 'rgba(255,255,255,0.6)', padding: '3px 0' }}>
      <span>{label}</span>
      <span style={{ textAlign: 'right', color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap' }}>
        {value}{note && <span style={{ display: 'block', fontSize: '0.68rem', color: 'rgba(255,255,255,0.6)' }}>{note}</span>}
      </span>
    </div>
  );
}

// Zelfde card-look als WalletScan.tsx
const card: React.CSSProperties = {
  marginTop: '20px',
  maxWidth: '360px',
  background: 'linear-gradient(135deg, rgba(20,241,149,0.08) 0%, rgba(153,69,255,0.10) 100%)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '14px',
  padding: '18px 20px',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  fontFamily: 'General Sans, sans-serif',
};
