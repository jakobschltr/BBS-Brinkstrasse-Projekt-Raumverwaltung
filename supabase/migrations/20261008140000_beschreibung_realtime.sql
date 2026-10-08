-- Optionale Beschreibung zu Reservierungen und Live-Aktualisierung per Supabase Realtime.

alter table public.reservierungen
    add column beschreibung text not null default ''
        check (length(beschreibung) <= 2000);

-- Realtime liefert Änderungen nur für Zeilen, die der Nutzer per RLS lesen darf
alter publication supabase_realtime add table public.reservierungen, public.raeume;

-- Anzeigename: Profilname, sonst E-Mail aus dem Profil, sonst E-Mail aus auth.users
create or replace function public.anzeigename(uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(
        (select coalesce(nullif(trim(display_name), ''), nullif(email, '')) from public.profiles where id = uid),
        (select email from auth.users where id = uid),
        ''
    );
$$;

revoke all on function public.anzeigename(uuid) from public, anon, authenticated;

create or replace function public.reservierung_pruefen()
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
        new.von := public.anzeigename(auth.uid());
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

-- Bestehende Buchungen ohne Namen nachtragen (Trigger umgehen, sonst greift die Vergangenheitsprüfung)
alter table public.reservierungen disable trigger reservierungen_pruefen;
update public.reservierungen set von = public.anzeigename(user_id) where von = '';
alter table public.reservierungen enable trigger reservierungen_pruefen;
