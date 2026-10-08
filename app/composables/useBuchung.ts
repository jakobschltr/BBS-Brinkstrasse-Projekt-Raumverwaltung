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
}

type ReservierungZeile = {
    id: number;
    raum_id: number;
    datum: string;
    start_min: number;
    ende_min: number;
    personen: number;
    titel: string;
    von: string;
    user_id: string;
};

const ausZeile = (z: ReservierungZeile): Reservierung => ({
    id: z.id,
    raumId: z.raum_id,
    datum: z.datum,
    start: z.start_min,
    ende: z.ende_min,
    personen: z.personen,
    titel: z.titel,
    von: z.von,
    userId: z.user_id,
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

export function useBuchung() {
    const supabase = useSupabaseClient();
    const { heute, jetzt, ersterTag, fruehestens } = useZeit();
    const { istFacility, userId } = useRolle();

    const raeume = useState<Raum[]>('raeume', () => []);
    const reservierungen = useState<Reservierung[]>('reservierungen', () => []);
    const dialog = useState<DialogEntwurf | null>('dialog', () => null);
    const toast = useState<{ text: string; undo?: () => void } | null>('toast', () => null);

    async function laden() {
        // ponytail: lädt alles ab 8 Wochen zurück; bei vielen Buchungen pro angezeigtem Zeitraum laden
        const ab = plusTage(montagVon(heute.value), -56);
        const [r, b] = await Promise.all([
            supabase.from('raeume').select('*').order('code'),
            supabase
                .from('reservierungen')
                .select('id, raum_id, datum, start_min, ende_min, personen, titel, von, user_id')
                .gte('datum', ab),
        ]);
        if (r.data) raeume.value = r.data as Raum[];
        if (b.data) reservierungen.value = b.data.map(ausZeile);
        return r.error ?? b.error;
    }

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
        const { id, von, raumId, datum, start, ende, personen, titel } = r;
        oeffneDialog({ id, von, raumId, datum, start, ende, personen, titel });
    }

    const alsZeile = (d: DialogEntwurf) => ({
        raum_id: d.raumId,
        datum: d.datum,
        start_min: d.start,
        ende_min: d.ende,
        personen: d.personen,
        titel: d.titel,
    });
    const SPALTEN = 'id, raum_id, datum, start_min, ende_min, personen, titel, von, user_id';

    /** Speichert den Entwurf; liefert eine Fehlermeldung oder null */
    async function speichern(d: DialogEntwurf): Promise<string | null> {
        if (d.id) {
            const { data, error } = await supabase
                .from('reservierungen')
                .update(alsZeile(d))
                .eq('id', d.id)
                .select(SPALTEN)
                .single();
            if (error) return fehlertext(error);
            reservierungen.value = reservierungen.value.map((r) =>
                r.id === d.id ? ausZeile(data) : r,
            );
            meldung('Reservierung geändert.');
        } else {
            const { data, error } = await supabase
                .from('reservierungen')
                .insert(alsZeile(d))
                .select(SPALTEN)
                .single();
            if (error) return fehlertext(error);
            const neu = ausZeile(data);
            reservierungen.value = [...reservierungen.value, neu];
            meldung(
                `${raum(neu.raumId)?.name} reserviert, ${zeit(neu.start)}–${zeit(neu.ende)}.`,
                () => storniere(neu.id, false),
            );
        }
        dialog.value = null;
        return null;
    }

    async function storniere(id: number, mitUndo = true) {
        const r = reservierungen.value.find((x) => x.id === id);
        if (!r || !darfBearbeiten(r)) return;
        const { error } = await supabase.from('reservierungen').delete().eq('id', id);
        if (error) return meldung(fehlertext(error));
        reservierungen.value = reservierungen.value.filter((x) => x.id !== id);
        meldung(
            'Reservierung storniert.',
            // Nur eigene Termine wiederherstellen, sonst liefe die neue Buchung auf den falschen Namen
            mitUndo && istMeine(r)
                ? async () => {
                      // Wiederherstellen = neu anlegen (bucht auf den Nutzer, der rückgängig macht)
                      const fehler = await speichern({ ...r, id: undefined });
                      if (fehler) meldung(fehler);
                  }
                : undefined,
        );
    }

    /** Raum anlegen oder ändern (nur Facility Management, per RLS abgesichert) */
    async function raumSpeichern(e: Raum): Promise<string | null> {
        const { id, ...werte } = e;
        const abfrage = id
            ? supabase.from('raeume').update(werte).eq('id', id)
            : supabase.from('raeume').insert(werte);
        const { data, error } = await abfrage.select('*').single();
        if (error) return fehlertext(error);
        const gespeichert = data as Raum;
        raeume.value = (
            id
                ? raeume.value.map((r) => (r.id === id ? gespeichert : r))
                : [...raeume.value, gespeichert]
        ).toSorted((a, b) => a.code.localeCompare(b.code));
        return null;
    }

    return {
        raeume,
        reservierungen,
        dialog,
        toast,
        laden,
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
        speichern,
        storniere,
        raumSpeichern,
    };
}
