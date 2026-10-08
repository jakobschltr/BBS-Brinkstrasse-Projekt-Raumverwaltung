import type { Raum, Reservierung } from '~/types/raum';

export interface DialogEntwurf {
    id?: number;
    /** Gebucht von; nur bei bestehenden Reservierungen gesetzt */
    von?: string;
    raumId: number;
    tag: number;
    start: number;
    ende: number;
    personen: number;
    titel: string;
}

// Platzhalter-Store; wird im nächsten Schritt durch Supabase-Abfragen ersetzt.
export function useBuchung() {
    const raeume = useState<Raum[]>('raeume', () => structuredClone(raeumeMock));
    const reservierungen = useState<Reservierung[]>('reservierungen', () =>
        structuredClone(reservierungenMock),
    );
    const dialog = useState<DialogEntwurf | null>('dialog', () => null);
    const toast = useState<{ text: string; undo?: () => void } | null>('toast', () => null);
    const { heute, jetzt, ersterTag, fruehestens } = useZeit();
    const { name, istFacility } = useRolle();

    const raum = (id: number) => raeume.value.find((r) => r.id === id);

    const imRaum = (raumId: number, tag: number) =>
        reservierungen.value
            .filter((r) => r.raumId === raumId && r.tag === tag)
            .toSorted((a, b) => a.start - b.start);

    const konflikte = (
        raumId: number,
        tag: number,
        start: number,
        ende: number,
        ignoriere?: number,
    ) => imRaum(raumId, tag).filter((r) => r.id !== ignoriere && r.start < ende && r.ende > start);

    const belegtJetzt = (raumId: number) =>
        reservierungen.value.find(
            (r) =>
                r.raumId === raumId &&
                r.tag === heute.value &&
                r.start <= jetzt.value &&
                r.ende > jetzt.value,
        );

    const istMeine = (r: Reservierung) => r.von === name.value;
    const darfBearbeiten = (r: Reservierung) => istMeine(r) || istFacility.value;

    function meldung(text: string, undo?: () => void) {
        toast.value = { text, undo };
    }

    const personenFuer = (raumId: number) => Math.min(4, raum(raumId)?.kapazitaet ?? 4);

    function oeffneDialog(d: Partial<DialogEntwurf> & { raumId: number }) {
        const tag = d.tag ?? ersterTag.value;
        const start = Math.min(Math.ceil(fruehestens(tag) / 30) * 30, TAG_ENDE - 15);
        dialog.value = {
            tag,
            start,
            ende: Math.min(start + 60, TAG_ENDE),
            personen: personenFuer(d.raumId),
            titel: '',
            ...d,
        };
    }

    /** Neue Reservierung ab einer Startzeit, höchstens 1 h und nicht in die nächste Belegung hinein */
    function oeffneAb(raumId: number, tag: number, start: number) {
        const naechste = imRaum(raumId, tag).find((x) => x.start >= start);
        const ende = Math.min(
            start + 60,
            naechste ? Math.max(naechste.start, start + 15) : TAG_ENDE,
            TAG_ENDE,
        );
        oeffneDialog({ raumId, tag, start, ende });
    }

    function bearbeite(r: Reservierung) {
        if (!darfBearbeiten(r)) return;
        const { id, von, raumId, tag, start, ende, titel } = r;
        oeffneDialog({ id, von, raumId, tag, start, ende, titel });
    }

    function speichern(d: DialogEntwurf) {
        const vorhanden = d.id ? reservierungen.value.find((x) => x.id === d.id) : undefined;
        const { raumId, tag, start, ende, titel } = d;
        if (vorhanden) {
            if (!darfBearbeiten(vorhanden)) return;
            Object.assign(vorhanden, { raumId, tag, start, ende, titel });
            meldung('Reservierung geändert.');
        } else {
            const id = Math.max(0, ...reservierungen.value.map((r) => r.id)) + 1;
            reservierungen.value.push({ id, raumId, tag, start, ende, titel, von: name.value });
            meldung(`${raum(raumId)?.name} reserviert, ${zeit(start)}–${zeit(ende)}.`, () =>
                storniere(id, false),
            );
        }
        dialog.value = null;
    }

    function storniere(id: number, mitUndo = true) {
        const r = reservierungen.value.find((x) => x.id === id);
        if (!r || !darfBearbeiten(r)) return;
        reservierungen.value = reservierungen.value.filter((x) => x.id !== id);
        meldung(
            'Reservierung storniert.',
            mitUndo ? () => reservierungen.value.push(r) : undefined,
        );
    }

    return {
        raeume,
        reservierungen,
        dialog,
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
        speichern,
        storniere,
    };
}
