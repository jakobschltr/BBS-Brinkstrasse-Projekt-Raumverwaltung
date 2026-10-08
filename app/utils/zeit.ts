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

export const zeit = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Position auf der Zeitleiste, auf den sichtbaren Tag begrenzt */
export const prozent = (m: number) =>
    `${((Math.min(Math.max(m, TAG_START), TAG_ENDE) - TAG_START) / TAG_SPANNE) * 100}%`;

export const STUNDEN = Array.from({ length: 13 }, (_, i) => 7 + i);
const ZEITEN = Array.from({ length: TAG_SPANNE / 15 + 1 }, (_, i) => TAG_START + i * 15);
// Beginn frühestens 07:00 und spätestens 18:45, Ende frühestens 07:15
export const startOptionen = ZEITEN.slice(0, -1).map((m) => ({ value: m, label: zeit(m) }));
export const endeOptionen = ZEITEN.slice(1).map((m) => ({ value: m, label: zeit(m) }));

/** Kurzform ohne führende Null und ohne ":00", z. B. 14 oder 9:30 */
export const kurzzeit = (m: number) =>
    m % 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : String(m / 60);
export const stunden = (m: number) =>
    `${(m / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h`;
export const standort = (r: { gebaeude: string; etage: string }) =>
    `Gebäude ${r.gebaeude}, ${r.etage}`;

const WOCHENTAGE = [
    { kurz: 'Mo', lang: 'Montag' },
    { kurz: 'Di', lang: 'Dienstag' },
    { kurz: 'Mi', lang: 'Mittwoch' },
    { kurz: 'Do', lang: 'Donnerstag' },
    { kurz: 'Fr', lang: 'Freitag' },
];

export interface Zeitstand {
    /** Montag der angezeigten Woche, YYYY-MM-DD */
    montag: string;
    /** Index des heutigen Tags (0 = Mo); -1 am Wochenende, dann wird die nächste Woche gezeigt */
    heute: number;
    /** Minuten seit 00:00 */
    jetzt: number;
}

/** Aktueller Stand in deutscher Zeit, unabhängig von der Zeitzone des Servers */
export function zeitstand(datum: Date): Zeitstand {
    const teile: Record<string, number> = Object.fromEntries(
        new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/Berlin',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        })
            .formatToParts(datum)
            .map((t) => [t.type, Number(t.value)]),
    );
    const { year = 0, month = 1, day = 1, hour = 0, minute = 0 } = teile;
    const tag = new Date(Date.UTC(year, month - 1, day));
    const wochentag = (tag.getUTCDay() + 6) % 7; // 0 = Montag
    const wochenende = wochentag > 4;
    const montag = new Date(tag);
    montag.setUTCDate(tag.getUTCDate() - wochentag + (wochenende ? 7 : 0));
    return {
        montag: montag.toISOString().slice(0, 10),
        heute: wochenende ? -1 : wochentag,
        jetzt: hour * 60 + minute,
    };
}

export function wochentage(montag: string) {
    return WOCHENTAGE.map((t, i) => {
        const d = new Date(`${montag}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() + i);
        const tt = String(d.getUTCDate()).padStart(2, '0');
        const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
        return { kurz: t.kurz, lang: t.lang, datum: `${tt}.${mm}.`, jahr: d.getUTCFullYear() };
    });
}

/** ISO-Kalenderwoche eines Montags */
export function kalenderwoche(montag: string) {
    const d = new Date(`${montag}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 3); // Donnerstag derselben Woche bestimmt das Jahr
    const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1);
    return Math.floor((d.getTime() - jan1) / 86_400_000 / 7) + 1;
}
