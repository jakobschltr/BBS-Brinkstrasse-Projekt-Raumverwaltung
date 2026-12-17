import { beforeEach, expect, test } from 'bun:test';
import { computed, ref, type Ref } from 'vue';
import { useBuchung } from '../app/composables/useBuchung';
import { useZeit } from '../app/composables/useZeit';
import type { Raum, Reservierung } from '../app/types/raum';
import * as zeitUtils from '../app/utils/zeit';

// Die Auto-Imports von Nuxt gibt es in bun test nicht, daher hier als globale Attrappen.
// Ob die Datenbank Doppelbuchungen ablehnt, prüft supabase/tests/buchung.test.sql.
const HEUTE = '2026-10-08'; // Donnerstag

const raum: Raum = {
    id: 1,
    name: 'Ems',
    code: 'A-1.04',
    gebaeude: 'A',
    etage: '1. OG',
    kapazitaet: 8,
    ausstattung: [],
    aktiv: true,
    hinweis: '',
};
const termin: Reservierung = {
    id: 10,
    raumId: 1,
    datum: HEUTE,
    start: 600, // 10:00
    ende: 660, // 11:00
    personen: 4,
    titel: 'Termin',
    beschreibung: '',
    von: 'Ich',
    userId: 'ich',
};
const entwurf = { raumId: 1, datum: HEUTE, start: 600, ende: 660, personen: 4, titel: 'Neu' };

let zustand: Map<string, Ref>;
let reservierungen: Ref<Reservierung[]>;
let istFacility: Ref<boolean>;
let dbFehler: { code: string; message: string } | null;
let geloescht: number[];

const supabase = {
    from: () => ({
        insert: (zeile: object) => ({
            select: () => ({
                single: async () =>
                    dbFehler
                        ? { data: null, error: dbFehler }
                        : { data: { ...zeile, id: 99, von: 'Ich', user_id: 'ich' }, error: null },
            }),
        }),
        delete: () => ({
            eq: async (_: string, id: number) => {
                if (!dbFehler) geloescht.push(id);
                return { error: dbFehler };
            },
        }),
    }),
};

type MutationOptionen = {
    mutation: (x: unknown) => Promise<unknown>;
    onSuccess?: (x: unknown) => void;
    onSettled?: () => void;
};

Object.assign(globalThis, {
    ...zeitUtils,
    computed,
    useZeit,
    useState: (key: string, init: () => unknown) => {
        if (!zustand.has(key)) zustand.set(key, ref(init()));
        return zustand.get(key);
    },
    useSupabaseClient: () => supabase,
    useRolle: () => ({ istFacility, userId: ref('ich') }),
    useQuery: (optionen: () => { key: readonly string[] }) => ({
        data: optionen().key[0] === 'raeume' ? ref([raum]) : reservierungen,
    }),
    useQueryCache: () => ({
        setQueryData: (_: unknown, f: (alt: Reservierung[]) => Reservierung[]) => {
            reservierungen.value = f(reservierungen.value);
        },
        invalidateQueries: () => {},
    }),
    useMutation: ({ mutation, onSuccess, onSettled }: MutationOptionen) => ({
        isLoading: ref(false),
        mutateAsync: async (x: unknown) => {
            try {
                const ergebnis = await mutation(x);
                onSuccess?.(ergebnis);
                return ergebnis;
            } finally {
                onSettled?.();
            }
        },
    }),
});

beforeEach(() => {
    zustand = new Map([['zeitstand', ref({ heute: HEUTE, jetzt: 615 })]]); // 10:15
    reservierungen = ref([termin]);
    istFacility = ref(false);
    dbFehler = null;
    geloescht = [];
});

test('Konflikte: Überschneidung ja, direkt anschließend nein', () => {
    const { konflikte } = useBuchung();
    const anzahl = (start: number, ende: number) => konflikte(1, HEUTE, start, ende).length;

    expect(anzahl(600, 660)).toBe(1); // identisch
    expect(anzahl(585, 615)).toBe(1); // ragt vorne hinein
    expect(anzahl(645, 700)).toBe(1); // ragt hinten hinein
    expect(anzahl(615, 630)).toBe(1); // liegt innerhalb
    expect(anzahl(540, 720)).toBe(1); // umschließt
    expect(anzahl(540, 600)).toBe(0); // endet bei Beginn
    expect(anzahl(660, 720)).toBe(0); // beginnt bei Ende
});

test('Konflikte: anderer Raum, anderer Tag und der bearbeitete Termin selbst zählen nicht', () => {
    const { konflikte } = useBuchung();
    expect(konflikte(2, HEUTE, 600, 660)).toEqual([]);
    expect(konflikte(1, '2026-10-09', 600, 660)).toEqual([]);
    expect(konflikte(1, HEUTE, 600, 660, termin.id)).toEqual([]);
});

test('Belegt jetzt: Beginn zählt mit, Ende nicht', () => {
    const { belegtJetzt } = useBuchung();
    const um = (jetzt: number) => {
        zustand.get('zeitstand')!.value = { heute: HEUTE, jetzt };
        return belegtJetzt(1)?.id;
    };
    expect(um(599)).toBeUndefined();
    expect(um(600)).toBe(10);
    expect(um(659)).toBe(10);
    expect(um(660)).toBeUndefined();
});

test('Neue Buchung dauert höchstens 1 h und endet vor dem nächsten Termin und um 19:00', () => {
    const { oeffneAb, dialog } = useBuchung();
    const ende = (start: number) => {
        oeffneAb(1, HEUTE, start);
        return dialog.value?.ende;
    };
    expect(ende(720)).toBe(780);
    expect(ende(570)).toBe(600);
    expect(ende(1110)).toBe(1140);
});

test('Speichern übernimmt die Buchung und schließt den Dialog', async () => {
    const { speichern, dialog, konflikte, oeffneAb } = useBuchung();
    oeffneAb(1, HEUTE, 720);
    const neu = { ...entwurf, start: 720, ende: 780, beschreibung: '' };
    expect(await speichern(neu)).toBeUndefined();
    expect(dialog.value).toBeUndefined();
    expect(konflikte(1, HEUTE, 720, 780).map((r) => r.id)).toEqual([99]);
});

test('Lehnt die Datenbank ab, kommt eine verständliche Meldung und nichts wird übernommen', async () => {
    const { speichern, dialog, oeffneAb } = useBuchung();
    const versuch = (code: string, message: string) => {
        dbFehler = { code, message };
        return speichern({ ...entwurf, beschreibung: '' });
    };
    oeffneAb(1, HEUTE, 600);

    expect(await versuch('23P01', 'exclusion constraint')).toBe(
        'Der Raum ist in diesem Zeitraum inzwischen belegt.',
    );
    expect(await versuch('23514', 'violates check constraint "reservierungen_datum_check"')).toBe(
        'Am Wochenende kann nicht gebucht werden.',
    );
    expect(await versuch('23514', 'Ems ist gesperrt.')).toBe('Ems ist gesperrt.');
    expect(await versuch('XX000', 'intern')).toBe(
        'Speichern fehlgeschlagen. Bitte erneut versuchen.',
    );
    expect(dialog.value).toBeDefined();
    expect(reservierungen.value).toEqual([termin]);
});

test('Stornieren: eigene ja, fremde nur als Facility Management', async () => {
    const fremd = { ...termin, id: 11, start: 700, ende: 760, userId: 'andere' };
    reservierungen.value = [termin, fremd];
    const { storniere } = useBuchung();

    await storniere(fremd.id);
    expect(geloescht).toEqual([]);
    await storniere(termin.id);
    expect(geloescht).toEqual([termin.id]);

    istFacility.value = true;
    await storniere(fremd.id);
    expect(geloescht).toEqual([termin.id, fremd.id]);
    expect(reservierungen.value).toEqual([]);
});
