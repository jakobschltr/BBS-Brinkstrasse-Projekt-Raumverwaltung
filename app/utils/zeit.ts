export const TAG_START = 420; // 07:00
export const TAG_ENDE = 1140; // 19:00
export const TAG_SPANNE = TAG_ENDE - TAG_START;

export const zeit = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Position auf der Zeitleiste, auf den sichtbaren Tag begrenzt */
export const prozent = (m: number) =>
    `${((Math.min(Math.max(m, TAG_START), TAG_ENDE) - TAG_START) / TAG_SPANNE) * 100}%`;

export const STUNDEN = Array.from({ length: 13 }, (_, i) => 7 + i);

/** Mögliche Startminuten ab `ab` im Viertelstunden-Raster, bei denen `dauer` noch in den Tag passt */
export const startzeiten = (ab: number, dauer: number) =>
    Array.from({ length: Math.floor((TAG_ENDE - dauer - ab) / 15) + 1 }, (_, i) => ab + i * 15);

/** Kurzform ohne führende Null und ohne ":00", z. B. 14 oder 9:30 */
export const kurzzeit = (m: number) =>
    m % 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : String(m / 60);
export const stunden = (m: number) =>
    `${(m / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h`;
export const standort = (r: { gebaeude: string; etage: string }) =>
    `Gebäude ${r.gebaeude}, ${r.etage}`;

/** Kalenderdatum als YYYY-MM-DD (lexikografisch sortier- und vergleichbar) */
export type Datum = string;

export const istDatum = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

const WOCHENTAGE = [
    { kurz: 'Mo', lang: 'Montag' },
    { kurz: 'Di', lang: 'Dienstag' },
    { kurz: 'Mi', lang: 'Mittwoch' },
    { kurz: 'Do', lang: 'Donnerstag' },
    { kurz: 'Fr', lang: 'Freitag' },
    { kurz: 'Sa', lang: 'Samstag' },
    { kurz: 'So', lang: 'Sonntag' },
] as const;

const alsDate = (d: Datum) => new Date(`${d}T00:00:00Z`);

export const plusTage = (d: Datum, n: number): Datum => {
    const x = alsDate(d);
    x.setUTCDate(x.getUTCDate() + n);
    return x.toISOString().slice(0, 10);
};

/** 0 = Montag … 6 = Sonntag */
export const wochentag = (d: Datum) => (alsDate(d).getUTCDay() + 6) % 7;
export const istWochenende = (d: Datum) => wochentag(d) > 4;
export const montagVon = (d: Datum) => plusTage(d, -wochentag(d));
/** Samstag/Sonntag → folgender Montag, sonst unverändert */
export const werktag = (d: Datum) => (istWochenende(d) ? plusTage(d, 7 - wochentag(d)) : d);
/** Mo–Fr der Woche, die mit `montag` beginnt */
export const arbeitswoche = (montag: Datum) => [0, 1, 2, 3, 4].map((i) => plusTage(montag, i));

export const tagInfo = (d: Datum) => {
    const [jahr, monat, tag] = d.split('-');
    const { kurz, lang } = WOCHENTAGE[wochentag(d)] ?? { kurz: '', lang: '' };
    return { kurz, lang, datum: `${tag}.${monat}.`, jahr: Number(jahr) };
};
/** z. B. "Donnerstag, 08.10.2026" */
export const tagLang = (d: Datum) => {
    const { lang, datum, jahr } = tagInfo(d);
    return `${lang}, ${datum}${jahr}`;
};

/** ISO-Kalenderwoche */
export const kalenderwoche = (d: Datum) => {
    const donnerstag = alsDate(plusTage(montagVon(d), 3)); // bestimmt das Jahr der Woche
    const jan1 = Date.UTC(donnerstag.getUTCFullYear(), 0, 1);
    return Math.floor((donnerstag.getTime() - jan1) / 86_400_000 / 7) + 1;
};

/** Heutiges Datum und Uhrzeit in deutscher Zeit, unabhängig von der Zeitzone des Servers */
export const zeitstand = (jetzt: Date): { heute: Datum; jetzt: number } => {
    const teile: Record<string, string> = Object.fromEntries(
        new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/Berlin',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        })
            .formatToParts(jetzt)
            .map((t) => [t.type, t.value]),
    );
    return {
        heute: `${teile.year}-${teile.month}-${teile.day}`,
        jetzt: Number(teile.hour) * 60 + Number(teile.minute),
    };
};
