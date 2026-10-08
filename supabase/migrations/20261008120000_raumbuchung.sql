-- Räume und Reservierungen für die Raumbuchung, Rollen über profiles.rolle.

create extension if not exists btree_gist with schema extensions;

-- Rollen ---------------------------------------------------------------------

alter table public.profiles
    add column rolle text not null default 'mitarbeiter'
        check (rolle in ('mitarbeiter', 'facility_management'));

comment on column public.profiles.rolle is
    'Nur per SQL/Service-Role änderbar (kein Update-Grant für authenticated).';

create function public.ist_facility()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(
        (select rolle = 'facility_management' from public.profiles where id = (select auth.uid())),
        false
    );
$$;

revoke all on function public.ist_facility() from public, anon;
grant execute on function public.ist_facility() to authenticated;

-- Räume ----------------------------------------------------------------------

create table public.raeume (
    id bigint generated always as identity primary key,
    name text not null check (length(trim(name)) > 0),
    code text not null unique check (length(trim(code)) > 0),
    gebaeude text not null check (gebaeude in ('A', 'B')),
    etage text not null,
    kapazitaet integer not null check (kapazitaet > 0),
    ausstattung text[] not null default '{}',
    aktiv boolean not null default true,
    hinweis text not null default ''
);

alter table public.raeume enable row level security;

revoke all on table public.raeume from anon, authenticated;
grant select, insert, update on table public.raeume to authenticated;

create policy raeume_lesen on public.raeume
    for select to authenticated
    using (true);

create policy raeume_anlegen on public.raeume
    for insert to authenticated
    with check ((select public.ist_facility()));

create policy raeume_aendern on public.raeume
    for update to authenticated
    using ((select public.ist_facility()))
    with check ((select public.ist_facility()));

-- Reservierungen -------------------------------------------------------------

create table public.reservierungen (
    id bigint generated always as identity primary key,
    raum_id bigint not null references public.raeume (id) on delete cascade,
    datum date not null,
    -- Minuten seit 00:00, Buchungsfenster 07:00–19:00
    start_min integer not null,
    ende_min integer not null,
    personen integer not null default 1 check (personen > 0),
    titel text not null check (length(trim(titel)) > 0),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    -- Anzeigename zum Buchungszeitpunkt (vom Trigger gesetzt, nicht vom Client)
    von text not null default '',
    created_at timestamptz not null default now(),
    check (start_min >= 420 and ende_min <= 1140 and ende_min > start_min),
    check (extract(isodow from datum) < 6),
    -- Kein Raum doppelt belegt, auch bei gleichzeitigen Buchungen
    constraint keine_ueberschneidung exclude using gist (
        raum_id with =,
        datum with =,
        int4range(start_min, ende_min) with &&
    )
);

create index reservierungen_datum_idx on public.reservierungen (datum);

alter table public.reservierungen enable row level security;

revoke all on table public.reservierungen from anon, authenticated;
grant select, insert, update, delete on table public.reservierungen to authenticated;

create policy reservierungen_lesen on public.reservierungen
    for select to authenticated
    using (true);

create policy reservierungen_anlegen on public.reservierungen
    for insert to authenticated
    with check (user_id = (select auth.uid()));

create policy reservierungen_aendern on public.reservierungen
    for update to authenticated
    using (user_id = (select auth.uid()) or (select public.ist_facility()))
    with check (user_id = (select auth.uid()) or (select public.ist_facility()));

create policy reservierungen_loeschen on public.reservierungen
    for delete to authenticated
    using (user_id = (select auth.uid()) or (select public.ist_facility()));

-- Regeln, die sich nicht als CHECK ausdrücken lassen
create function public.reservierung_pruefen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    raum public.raeume;
begin
    if tg_op = 'INSERT' then
        new.user_id := auth.uid();
        new.von := coalesce(
            (select coalesce(nullif(display_name, ''), email) from public.profiles where id = auth.uid()),
            ''
        );
    else
        -- Buchende Person bleibt beim Bearbeiten erhalten
        new.user_id := old.user_id;
        new.von := old.von;
        new.created_at := old.created_at;
    end if;

    if tg_op = 'INSERT'
        or (new.datum, new.start_min, new.raum_id) is distinct from (old.datum, old.start_min, old.raum_id)
    then
        if (new.datum + make_interval(mins => new.start_min)) at time zone 'Europe/Berlin' < now() then
            raise exception 'Der Beginn liegt in der Vergangenheit.' using errcode = 'check_violation';
        end if;
    end if;

    select * into raum from public.raeume where id = new.raum_id;
    if not raum.aktiv then
        raise exception '% ist gesperrt.', raum.name using errcode = 'check_violation';
    end if;
    if new.personen > raum.kapazitaet then
        raise exception '% ist für höchstens % Personen ausgelegt.', raum.name, raum.kapazitaet
            using errcode = 'check_violation';
    end if;

    return new;
end;
$$;

create trigger reservierungen_pruefen
    before insert or update on public.reservierungen
    for each row
    execute function public.reservierung_pruefen();

-- Stammdaten -----------------------------------------------------------------

insert into public.raeume (name, code, gebaeude, etage, kapazitaet, ausstattung, aktiv, hinweis)
values
    ('Konferenzraum Hase', 'A-2.01', 'A', '2. OG', 20, array['Videokonferenz', 'Projektor', 'Whiteboard'], true, ''),
    ('Besprechungsraum Ems', 'A-1.04', 'A', '1. OG', 8, array['Bildschirm', 'Whiteboard'], true, ''),
    ('Schulungsraum Prüffeld', 'B-0.02', 'B', 'EG', 16, array['Projektor', 'Laptops'], true, ''),
    ('Projektraum Sensorik 1', 'B-1.11', 'B', '1. OG', 4, array['Whiteboard'], true, ''),
    ('Besprechungsraum Westerberg', 'A-3.02', 'A', '3. OG', 6, array['Videokonferenz'], true, ''),
    ('Konferenzraum Piesberg', 'A-3.01', 'A', '3. OG', 14, array['Videokonferenz', 'Bildschirm', 'Whiteboard'], true, ''),
    ('Besprechungsraum Nette', 'A-2.05', 'A', '2. OG', 8, array['Videokonferenz', 'Bildschirm'], true, ''),
    ('Besprechungsraum Gertrudenberg', 'A-2.07', 'A', '2. OG', 10, array['Videokonferenz', 'Whiteboard'], true, ''),
    ('Besprechungsraum Düte', 'A-1.06', 'A', '1. OG', 6, array['Bildschirm'], true, ''),
    ('Besprechungsraum Hasetor', 'A-1.09', 'A', '1. OG', 4, array['Bildschirm'], true, ''),
    ('Besprechungsraum Schinkel', 'A-0.03', 'A', 'EG', 6, array['Bildschirm', 'Whiteboard'], true, ''),
    ('Telefonraum Katharinen', 'A-2.10', 'A', '2. OG', 2, array['Videokonferenz'], true, ''),
    ('Konferenzraum Dodesheide', 'B-2.01', 'B', '2. OG', 12, array['Videokonferenz', 'Projektor'], true, ''),
    ('Schulungsraum Fertigung', 'B-0.05', 'B', 'EG', 12, array['Projektor', 'Whiteboard'], true, ''),
    ('Projektraum Sensorik 2', 'B-1.12', 'B', '1. OG', 4, array['Whiteboard', 'Bildschirm'], true, ''),
    ('Projektraum Aktorik', 'B-2.03', 'B', '2. OG', 6, array['Whiteboard', 'Bildschirm'], true, ''),
    ('Besprechungsraum Kalibrierlabor', 'B-1.02', 'B', '1. OG', 6, array['Bildschirm', 'Whiteboard'], true, ''),
    ('Besprechungsraum Rubbenbruch', 'B-0.08', 'B', 'EG', 8, array['Projektor', 'Whiteboard'], false, 'Umbau Lüftung bis 16.10.')
on conflict (code) do nothing;

-- Login-Seite: freie Räume je Gebäude, auch ohne Anmeldung (nur Anzahlen, keine Details)
create function public.freie_raeume_jetzt()
returns table (gebaeude text, frei integer, gesamt integer)
language sql
stable
security definer
set search_path = ''
as $$
    with jetzt as (select (now() at time zone 'Europe/Berlin') as t)
    select
        r.gebaeude,
        count(*) filter (
            where not exists (
                select 1 from public.reservierungen b, jetzt
                where b.raum_id = r.id
                    and b.datum = jetzt.t::date
                    and extract(hour from jetzt.t) * 60 + extract(minute from jetzt.t)
                        between b.start_min and b.ende_min - 1
            )
        )::integer,
        count(*)::integer
    from public.raeume r
    where r.aktiv
    group by r.gebaeude
    order by r.gebaeude;
$$;

revoke all on function public.freie_raeume_jetzt() from public;
grant execute on function public.freie_raeume_jetzt() to anon, authenticated;
