import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '~/types/database.types';
import type { Raum, Reservierung } from '~/types/raum';

export interface DialogEntwurf {
    id?: number;
    /** Gebucht von; nur bei bestehenden Reservierungen gesetzt */
    von?: string;
    raumId: number;
    datum: Datum;
    start: number;
    ende: number;
    personen: number;
    titel: string;
    beschreibung: string;
}

type Zeile = Database['public']['Tables']['reservierungen']['Row'];
const SPALTEN =
    'id, raum_id, datum, start_min, ende_min, personen, titel, beschreibung, von, user_id' as const;

export const ausZeile = (
    z: Pick<
        Zeile,
        | 'id'
        | 'raum_id'
        | 'datum'
        | 'start_min'
        | 'ende_min'
        | 'personen'
        | 'titel'
        | 'beschreibung'
        | 'von'
        | 'user_id'
    >,
): Reservierung => ({
    id: z.id,
    raumId: z.raum_id,
    datum: z.datum,
    start: z.start_min,
    ende: z.ende_min,
    personen: z.personen,
    titel: z.titel,
    beschreibung: z.beschreibung,
    von: z.von,
    userId: z.user_id,
});

const alsZeile = (d: DialogEntwurf) => ({
    raum_id: d.raumId,
    datum: d.datum,
    start_min: d.start,
    ende_min: d.ende,
    personen: d.personen,
    titel: d.titel,
    beschreibung: d.beschreibung,
});

/** Verständliche Meldung für Fehler aus Supabase (Constraints, Trigger, RLS) */
function fehlertext(e: { code?: string; message: string }) {
    if (e.code === '23P01') return 'Der Raum ist in diesem Zeitraum inzwischen belegt.';
    if (e.code === '23505') return 'Die Raumnummer ist bereits vergeben.';
    if (e.code === '42501') return 'Dafür fehlt die Berechtigung.';
    if (e.code === '23514' && e.message.includes('datum_check'))
        return 'Am Wochenende kann nicht gebucht werden.';
    if (e.code === '23514' && !e.message.includes('constraint')) return e.message;
    return 'Speichern fehlgeschlagen. Bitte erneut versuchen.';
}

/** Supabase-Fehler als Error werfen, damit Colada ihn als Fehlerzustand führt */
class SupabaseFehler extends Error {
    constructor(public readonly original: { code?: string; message: string }) {
        super(fehlertext(original));
    }
}

export const RAEUME_KEY = ['raeume'];
export const RESERVIERUNGEN_KEY = ['reservierungen'];

export const raeumeQuery = (supabase: SupabaseClient<Database>) => ({
    key: RAEUME_KEY,
    staleTime: 60_000,
    async query(): Promise<Raum[]> {
        const { data, error } = await supabase.from('raeume').select('*').order('code');
        if (error) throw new SupabaseFehler(error);
        return data as Raum[];
    },
});

export const reservierungenQuery = (supabase: SupabaseClient<Database>, ab: Datum) => ({
    key: RESERVIERUNGEN_KEY,
    staleTime: 30_000,
    async query(): Promise<Reservierung[]> {
        // ponytail: lädt alles ab 8 Wochen zurück; bei vielen Buchungen pro angezeigtem Zeitraum laden
        const { data, error } = await supabase
            .from('reservierungen')
            .select(SPALTEN)
            .gte('datum', ab);
        if (error) throw new SupabaseFehler(error);
        return data.map(ausZeile);
    },
});

export function useBuchung() {
    const supabase = useSupabaseClient<Database>();
    const cache = useQueryCache();
    const { heute, jetzt, ersterTag, fruehestens } = useZeit();
    const { istFacility, userId } = useRolle();

    // Ohne Anmeldung blockt RLS die Abfragen (z. B. Toast auf der Login-Seite), daher nur mit Nutzer
    const raeumeAbfrage = useQuery(() => ({ ...raeumeQuery(supabase), enabled: !!userId.value }));
    const reservierungenAbfrage = useQuery(() => ({
        ...reservierungenQuery(supabase, plusTage(montagVon(heute.value), -56)),
        enabled: !!userId.value,
    }));
    const raeume = computed(() => raeumeAbfrage.data.value ?? []);
    const reservierungen = computed(() => reservierungenAbfrage.data.value ?? []);

    const dialog = useState<DialogEntwurf | null>('dialog', () => null);
    /** Nur-Lese-Ansicht für Termine, die man nicht bearbeiten darf */
    const ansicht = useState<Reservierung | null>('ansicht', () => null);
    const toast = useState<{ text: string; undo?: () => void } | null>('toast', () => null);

    const raum = (id: number) => raeume.value.find((r) => r.id === id);

    const imRaum = (raumId: number, datum: Datum) =>
        reservierungen.value
            .filter((r) => r.raumId === raumId && r.datum === datum)
            .toSorted((a, b) => a.start - b.start);

    const konflikte = (
        raumId: number,
        datum: Datum,
        start: number,
        ende: number,
        ignoriere?: number,
    ) =>
        imRaum(raumId, datum).filter((r) => r.id !== ignoriere && r.start < ende && r.ende > start);

    const belegtJetzt = (raumId: number) =>
        reservierungen.value.find(
            (r) =>
                r.raumId === raumId &&
                r.datum === heute.value &&
                r.start <= jetzt.value &&
                r.ende > jetzt.value,
        );

    const istMeine = (r: Reservierung) => r.userId === userId.value;
    const darfBearbeiten = (r: Reservierung) => istMeine(r) || istFacility.value;

    function meldung(text: string, undo?: () => void) {
        toast.value = { text, undo };
    }

    function oeffneDialog(d: Partial<DialogEntwurf> & { raumId: number }) {
        const datum = d.datum ?? ersterTag.value;
        const start = Math.min(Math.ceil(fruehestens(datum) / 30) * 30, TAG_ENDE - 15);
        dialog.value = {
            datum,
            start,
            ende: Math.min(start + 60, TAG_ENDE),
            personen: Math.min(4, raum(d.raumId)?.kapazitaet ?? 4),
            titel: '',
            beschreibung: '',
            ...d,
        };
    }

    /** Neue Reservierung ab einer Startzeit, höchstens 1 h und nicht in die nächste Belegung hinein */
    function oeffneAb(raumId: number, datum: Datum, start: number) {
        const naechste = imRaum(raumId, datum).find((x) => x.start >= start);
        const ende = Math.min(
            start + 60,
            naechste ? Math.max(naechste.start, start + 15) : TAG_ENDE,
            TAG_ENDE,
        );
        oeffneDialog({ raumId, datum, start, ende });
    }

    function bearbeite(r: Reservierung) {
        if (!darfBearbeiten(r)) return;
        const { id, von, raumId, datum, start, ende, personen, titel, beschreibung } = r;
        oeffneDialog({ id, von, raumId, datum, start, ende, personen, titel, beschreibung });
    }

    /** Klick auf einen Termin: bearbeiten, wenn erlaubt, sonst Details anzeigen */
    function zeige(r: Reservierung) {
        if (darfBearbeiten(r)) bearbeite(r);
        else ansicht.value = r;
    }

    const ersetzeReservierung = (neu: Reservierung) =>
        cache.setQueryData<Reservierung[]>(RESERVIERUNGEN_KEY, (alt = []) => [
            ...alt.filter((r) => r.id !== neu.id),
            neu,
        ]);
    const entferneReservierung = (id: number) =>
        cache.setQueryData<Reservierung[]>(RESERVIERUNGEN_KEY, (alt = []) =>
            alt.filter((r) => r.id !== id),
        );
    // Nach jeder Änderung neu laden, damit gleichzeitige Änderungen anderer mitkommen
    const neuLaden = () => cache.invalidateQueries({ key: RESERVIERUNGEN_KEY });

    const speichernMutation = useMutation({
        mutation: async (d: DialogEntwurf) => {
            const abfrage = d.id
                ? supabase.from('reservierungen').update(alsZeile(d)).eq('id', d.id)
                : supabase.from('reservierungen').insert(alsZeile(d));
            const { data, error } = await abfrage.select(SPALTEN).single();
            if (error) throw new SupabaseFehler(error);
            return ausZeile(data);
        },
        onSuccess: ersetzeReservierung,
        onSettled: neuLaden,
    });

    const stornoMutation = useMutation({
        mutation: async (id: number) => {
            const { error } = await supabase.from('reservierungen').delete().eq('id', id);
            if (error) throw new SupabaseFehler(error);
            return id;
        },
        onSuccess: entferneReservierung,
        onSettled: neuLaden,
    });

    const raumMutation = useMutation({
        mutation: async (e: Raum) => {
            const { id, ...werte } = e;
            const abfrage = id
                ? supabase.from('raeume').update(werte).eq('id', id)
                : supabase.from('raeume').insert(werte);
            const { data, error } = await abfrage.select('*').single();
            if (error) throw new SupabaseFehler(error);
            return data as Raum;
        },
        onSettled: () => cache.invalidateQueries({ key: RAEUME_KEY }),
    });

    /** Speichert den Entwurf; liefert eine Fehlermeldung oder null */
    async function speichern(d: DialogEntwurf): Promise<string | null> {
        try {
            const neu = await speichernMutation.mutateAsync(d);
            if (d.id) meldung('Reservierung geändert.');
            else
                meldung(
                    `${raum(neu.raumId)?.name} reserviert, ${zeit(neu.start)}–${zeit(neu.ende)}.`,
                    () => storniere(neu.id, false),
                );
            dialog.value = null;
            return null;
        } catch (e) {
            return (e as Error).message;
        }
    }

    async function storniere(id: number, mitUndo = true) {
        const r = reservierungen.value.find((x) => x.id === id);
        if (!r || !darfBearbeiten(r)) return;
        try {
            await stornoMutation.mutateAsync(id);
        } catch (e) {
            return meldung((e as Error).message);
        }
        meldung(
            'Reservierung storniert.',
            // Nur eigene Termine wiederherstellen, sonst liefe die neue Buchung auf den falschen Namen
            mitUndo && istMeine(r)
                ? async () => {
                      const fehler = await speichern({ ...r, id: undefined });
                      if (fehler) meldung(fehler);
                  }
                : undefined,
        );
    }

    /** Raum anlegen oder ändern (nur Facility Management, per RLS abgesichert) */
    async function raumSpeichern(e: Raum): Promise<string | null> {
        try {
            await raumMutation.mutateAsync(e);
            return null;
        } catch (err) {
            return (err as Error).message;
        }
    }

    return {
        raeume,
        reservierungen,
        raeumeAbfrage,
        reservierungenAbfrage,
        dialog,
        ansicht,
        toast,
        raum,
        imRaum,
        konflikte,
        belegtJetzt,
        istMeine,
        darfBearbeiten,
        meldung,
        oeffneDialog,
        oeffneAb,
        bearbeite,
        zeige,
        speichern,
        speichert: speichernMutation.isLoading,
        storniere,
        raumSpeichern,
        raumSpeichert: raumMutation.isLoading,
    };
}
