export const TAGE = [
    { kurz: 'Mo', lang: 'Montag', datum: '05.10.' },
    { kurz: 'Di', lang: 'Dienstag', datum: '06.10.' },
    { kurz: 'Mi', lang: 'Mittwoch', datum: '07.10.' },
    { kurz: 'Do', lang: 'Donnerstag', datum: '08.10.' },
    { kurz: 'Fr', lang: 'Freitag', datum: '09.10.' },
];

export const AUSSTATTUNG: Record<string, string> = {
    Videokonferenz: 'Videokonferenztechnik',
    Projektor: 'Projektor',
    Bildschirm: 'Bildschirm',
    Whiteboard: 'Whiteboard',
    Laptops: 'Schulungslaptops',
};

export const TAG_START = 420; // 07:00
export const TAG_ENDE = 1140; // 19:00
export const TAG_SPANNE = TAG_ENDE - TAG_START;
/** Platzhalter: "jetzt" = Dienstag 10:20 */
export const HEUTE = 1;
export const JETZT = 620;
export const ICH = 'Jana Hoffmann';

export const zeit = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const prozent = (m: number) => `${((m - TAG_START) / TAG_SPANNE) * 100}%`;

export const STUNDEN = Array.from({ length: 13 }, (_, i) => 7 + i);
export const ZEITEN = Array.from({ length: TAG_SPANNE / 15 + 1 }, (_, i) => TAG_START + i * 15);

/** Kurzform ohne führende Null und ohne ":00", z. B. 14 oder 9:30 */
export const kurzzeit = (m: number) =>
    m % 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : String(m / 60);
export const stunden = (m: number) =>
    `${(m / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h`;
export const standort = (r: { gebaeude: string; etage: string }) =>
    `Gebäude ${r.gebaeude}, ${r.etage}`;

/** Klickposition (Anteil 0–1) auf Zeitleiste → Startminute im 30-Min-Raster, heute nicht vor jetzt */
export function klickMinute(anteil: number, tag: number) {
    const m = TAG_START + Math.floor((anteil * TAG_SPANNE) / 30) * 30;
    return tag === HEUTE && m < JETZT ? Math.ceil(JETZT / 15) * 15 : m;
}

export const tagOptionen = (ab = 0) =>
    TAGE.map((d, i) => ({ value: i, label: d.kurz, sub: d.datum })).filter((o) => o.value >= ab);
export const zeitOptionen = ZEITEN.map((m) => ({ value: m, label: zeit(m) }));
