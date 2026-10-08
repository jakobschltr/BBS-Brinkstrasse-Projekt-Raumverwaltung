import type { Raum, Reservierung } from '~/types/raum';

export interface DialogEntwurf {
    id?: number;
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
            (r) => r.raumId === raumId && r.tag === HEUTE && r.start <= JETZT && r.ende > JETZT,
        );

    function meldung(text: string, undo?: () => void) {
        toast.value = { text, undo };
    }

    function oeffneDialog(d: Partial<DialogEntwurf> & { raumId: number }) {
        const start = Math.ceil(JETZT / 30) * 30;
        dialog.value = {
            tag: HEUTE,
            start,
            ende: start + 60,
            personen: Math.min(4, raum(d.raumId)?.kapazitaet ?? 4),
            titel: '',
            ...d,
        };
    }

    function bearbeite(r: Reservierung) {
        oeffneDialog({ ...r, personen: Math.min(4, raum(r.raumId)?.kapazitaet ?? 4) });
    }

    function speichern(d: DialogEntwurf) {
        const vorhanden = d.id ? reservierungen.value.find((x) => x.id === d.id) : undefined;
        if (vorhanden) {
            Object.assign(vorhanden, {
                raumId: d.raumId,
                tag: d.tag,
                start: d.start,
                ende: d.ende,
                titel: d.titel,
            });
            meldung('Reservierung geändert.');
        } else {
            const id = Math.max(0, ...reservierungen.value.map((r) => r.id)) + 1;
            reservierungen.value.push({ ...d, id, von: ICH });
            meldung(`${raum(d.raumId)?.name} reserviert, ${zeit(d.start)}–${zeit(d.ende)}.`, () =>
                storniere(id, false),
            );
        }
        dialog.value = null;
    }

    function storniere(id: number, mitUndo = true) {
        const r = reservierungen.value.find((x) => x.id === id);
        if (!r) return;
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
        meldung,
        oeffneDialog,
        bearbeite,
        speichern,
        storniere,
    };
}
