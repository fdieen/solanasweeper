-- Fee Payer mode in de sweep-logging
--
-- Twee kolommen erbij op sweep_events (migratie 0004), zodat te zien is hoeveel sweeps
-- gesponsord zijn en wat ons dat aan netwerkfee kostte:
--
--   sponsored               -- betaalde de sponsor-wallet het netwerkfee van deze tx?
--   sponsor_refund_lamports -- wat de tx in dezelfde transactie terugbetaalde aan de sponsor
--
-- Beide zijn nullable: rijen van vóór deze migratie en gebeurtenissen buiten een
-- transactie om (scan, preflight) hebben hier niets in staan. Nog steeds geen
-- persoonsgegevens: dit zijn bedragen in lamports en een ja/nee.

alter table public.sweep_events
  add column if not exists sponsored boolean,
  add column if not exists sponsor_refund_lamports bigint
    check (sponsor_refund_lamports is null or sponsor_refund_lamports >= 0);

-- "Hoeveel kost Fee Payer mode ons" is de vraag die we hiermee willen beantwoorden, dus
-- een index op alleen de gesponsorde rijen; de rest van de tabel blijft er buiten.
create index if not exists sweep_events_sponsored_idx
  on public.sweep_events (created_at desc)
  where sponsored is true;

-- Zelfde afscherming als 0004: de nieuwe kolommen erven RLS en de GRANTs van de tabel,
-- maar herhaal de revoke voor de zekerheid — schrijven gaat uitsluitend via /api/events
-- met de service role.
revoke all on table public.sweep_events from anon, authenticated;
grant all  on table public.sweep_events to service_role;
