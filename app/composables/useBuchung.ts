import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '~/types/database.types';
import type { Raum, Reservierung } from '~/types/raum';

/** Gebucht von (`von`) und `id` sind nur bei bestehenden Reservierungen gesetzt */
export type DialogEntwurf = Omit<Reservierung, 'id' | 'von' | 'userId'> &
    Partial<Pick<Reservierung, 'id' | 'von'>>;

export type Toast = { text: string; undo?: () => void };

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

type DbFehler = { code?: string; message: string };

const FEHLERTEXTE: Record<string, string> = {
    '23P01': 'Der Raum ist in diesem Zeitraum inzwischen belegt.',
    '23505': 'Die Raumnummer ist bereits vergeben.',
    '42501': 'Dafür fehlt die Berechtigung.',
};

/** Verständliche Meldung für Fehler aus Supabase (Constraints, Trigger, RLS) */
const fehlertext = ({ code = '', message }: DbFehler) => {
    if (code === '23514' && message.includes('datum_check'))
        return 'Am Wochenende kann nicht gebucht werden.';
    // Eigene Meldungen aus Triggern durchreichen, technische Constraint-Namen nicht
    if (code === '23514' && !message.includes('constraint')) return message;
    return FEHLERTEXTE[code] ?? 'Speichern fehlgeschlagen. Bitte erneut versuchen.';
};

/** Supabase-Fehler als Error, damit Colada ihn als Fehlerzustand führt */
const supabaseFehler = (e: DbFehler) => new Error(fehlertext(e), { cause: e });

export const RAEUME_KEY = ['raeume'] as const;
export const RESERVIERUNGEN_KEY = ['reservierungen'] as const;

export const raeumeQuery = (supabase: SupabaseClient<Database>) => ({
    key: RAEUME_KEY,
    staleTime: 60_000,
    async query(): Promise<Raum[]> {
        const { data, error } = await supabase.from('raeume').select('*').order('code');
        if (error) throw supabaseFehler(error);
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
        if (error) throw supabaseFehler(error);
        return data.map(ausZeile);
    },
});

export const useBuchung = () => {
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

    const dialog = useState<DialogEntwurf | undefined>('dialog', () => undefined);
    /** Nur-Lese-Ansicht für Termine, die man nicht bearbeiten darf */
    const ansicht = useState<Reservierung | undefined>('ansicht', () => undefined);
    const toast = useState<Toast | undefined>('toast', () => undefined);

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

    const meldung = (text: string, undo?: () => void) => {
        toast.value = { text, undo };
    };

    const oeffneDialog = (d: Partial<DialogEntwurf> & Pick<DialogEntwurf, 'raumId'>) => {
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
    };

    /** Neue Reservierung ab einer Startzeit, höchstens 1 h und nicht in die nächste Belegung hinein */
    const oeffneAb = (raumId: number, datum: Datum, start: number) => {
        const naechste = imRaum(raumId, datum).find((x) => x.start >= start);
        const ende = Math.min(
            start + 60,
            naechste ? Math.max(naechste.start, start + 15) : TAG_ENDE,
            TAG_ENDE,
        );
        oeffneDialog({ raumId, datum, start, ende });
    };

    const bearbeite = (r: Reservierung) => {
        if (!darfBearbeiten(r)) return;
        const { userId: _, ...entwurf } = r;
        oeffneDialog(entwurf);
    };

    /** Klick auf einen Termin: bearbeiten, wenn erlaubt, sonst Details anzeigen */
    const zeige = (r: Reservierung) => {
        if (!darfBearbeiten(r)) {
            ansicht.value = r;
            return;
        }
        bearbeite(r);
    };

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
            if (error) throw supabaseFehler(error);
            return ausZeile(data);
        },
        onSuccess: ersetzeReservierung,
        onSettled: neuLaden,
    });

    const stornoMutation = useMutation({
        mutation: async (id: number) => {
            const { error } = await supabase.from('reservierungen').delete().eq('id', id);
            if (error) throw supabaseFehler(error);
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
            if (error) throw supabaseFehler(error);
            return data as Raum;
        },
        onSettled: () => cache.invalidateQueries({ key: RAEUME_KEY }),
    });

    /** Speichert den Entwurf; liefert eine Fehlermeldung oder undefined */
    const speichern = async (d: DialogEntwurf): Promise<string | undefined> => {
        try {
            const neu = await speichernMutation.mutateAsync(d);
            meldung(
                d.id
                    ? 'Reservierung geändert.'
                    : `${raum(neu.raumId)?.name} reserviert, ${zeit(neu.start)}–${zeit(neu.ende)}.`,
                d.id ? undefined : () => storniere(neu.id, false),
            );
            dialog.value = undefined;
            return undefined;
        } catch (e) {
            return (e as Error).message;
        }
    };

    const storniere = async (id: number, mitUndo = true) => {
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
    };

    /** Raum anlegen oder ändern (nur Facility Management, per RLS abgesichert) */
    const raumSpeichern = async (e: Raum): Promise<string | undefined> => {
        try {
            await raumMutation.mutateAsync(e);
            return undefined;
        } catch (err) {
            return (err as Error).message;
        }
    };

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
};
