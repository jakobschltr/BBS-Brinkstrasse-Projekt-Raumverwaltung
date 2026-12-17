-- Buchungsregeln in der Datenbank. Ausführen mit: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(13);

insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'a@example.com'),
    ('00000000-0000-0000-0000-000000000002', 'b@example.com'),
    ('00000000-0000-0000-0000-000000000003', 'fm@example.com');
update public.profiles set rolle = 'facility_management'
    where id = '00000000-0000-0000-0000-000000000003';

insert into public.raeume (name, code, gebaeude, etage, kapazitaet, aktiv) values
    ('Testraum 1', 'T-1', 'A', 'EG', 4, true),
    ('Testraum 2', 'T-2', 'A', 'EG', 4, true),
    ('Testraum gesperrt', 'T-3', 'A', 'EG', 4, false);

-- Montag, 05.01.2099, wenn nicht anders angegeben
create function pg_temp.buche(
    code text, start_min int, ende_min int, datum date default '2099-01-05', personen int default 2
) returns void language sql as $$
    insert into public.reservierungen (raum_id, datum, start_min, ende_min, personen, titel)
    select id, $4, $2, $3, $5, 'Test' from public.raeume r where r.code = $1;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';

select lives_ok($$select pg_temp.buche('T-1', 600, 660)$$, 'Freier Raum ist buchbar');

-- Ab hier bucht eine andere Person
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}';

select throws_ok($$select pg_temp.buche('T-1', 600, 660)$$, '23P01', null, 'Doppelbuchung abgelehnt');
select throws_ok($$select pg_temp.buche('T-1', 645, 700)$$, '23P01', null, 'Teilüberschneidung abgelehnt');
select lives_ok($$select pg_temp.buche('T-1', 660, 720)$$, 'Direkt anschließend erlaubt');
select lives_ok($$select pg_temp.buche('T-2', 600, 660)$$, 'Anderer Raum zur selben Zeit erlaubt');
select throws_ok(
    $$update public.reservierungen set start_min = 630 where start_min = 660$$,
    '23P01', null, 'Verschieben in einen belegten Zeitraum abgelehnt');

select throws_ok($$select pg_temp.buche('T-1', 600, 660, '2099-01-03')$$, '23514', null, 'Samstag abgelehnt');
select throws_ok($$select pg_temp.buche('T-1', 600, 660, '2020-01-06')$$,
    '23514', 'Der Beginn liegt in der Vergangenheit.', 'Vergangenheit abgelehnt');
select throws_ok($$select pg_temp.buche('T-1', 1110, 1155)$$, '23514', null, 'Nach 19:00 abgelehnt');
select throws_ok($$select pg_temp.buche('T-3', 600, 660)$$,
    '23514', 'Testraum gesperrt ist gesperrt.', 'Gesperrter Raum abgelehnt');
select throws_ok($$select pg_temp.buche('T-1', 800, 860, '2099-01-05', 5)$$,
    '23514', 'Testraum 1 ist für höchstens 4 Personen ausgelegt.', 'Zu viele Personen abgelehnt');

-- RLS: fremde Buchungen löscht nur das Facility Management
create function pg_temp.loesche_fremde() returns bigint language sql as $$
    with weg as (
        delete from public.reservierungen
        where user_id = '00000000-0000-0000-0000-000000000001' returning 1
    ) select count(*) from weg;
$$;
select is(pg_temp.loesche_fremde(), 0::bigint, 'Fremde Buchung bleibt bestehen');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated"}';
select is(pg_temp.loesche_fremde(), 1::bigint, 'Facility Management darf fremde Buchung löschen');

select * from finish();
rollback;
