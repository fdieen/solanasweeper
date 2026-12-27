import { redirect } from 'next/navigation';
import { parseWallet } from '@/lib/serverScan';

/**
 * GET /check?wallet=<adres> — vangnet voor de checker-form vóór hydratie.
 * Plakt iemand op een trage telefoon een adres en drukt op Enter voordat de JS geladen is,
 * dan verstuurt de browser de form gewoon. Zonder action herlaadde de pagina leeg; nu komt
 * hij op de server-gerenderde /check/<adres> met het resultaat.
 */
export default async function CheckRedirect({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { wallet, mine } = await searchParams;
  const raw = (Array.isArray(wallet) ? wallet[0] : wallet ?? '').trim();
  const pk = raw ? parseWallet(raw) : null;
  redirect(pk ? `/check/${pk.toBase58()}${mine === '1' ? '?mine=1' : ''}` : '/');
}
