/**
 * Aktuelle Woche, heutiger Tag und Uhrzeit. Wird pro Request auf dem Server berechnet und
 * per useState an den Browser übergeben (keine Hydration-Abweichung); app.vue aktualisiert minütlich.
 */
export function useZeit() {
    const stand = useState('zeitstand', () => zeitstand(new Date()));

    const heute = computed(() => stand.value.heute);
    const jetzt = computed(() => stand.value.jetzt);
    const tage = computed(() => wochentage(stand.value.montag));
    const kw = computed(() => kalenderwoche(stand.value.montag));
    /** Erster Tag, an dem noch gebucht werden kann */
    const ersterTag = computed(() =>
        Math.min(Math.max(heute.value + (jetzt.value >= TAG_ENDE - 15 ? 1 : 0), 0), 4),
    );

    /** Liegt der Zeitpunkt (Tag + Minute) vor jetzt? */
    const vorbei = (tag: number, minute: number) =>
        tag < heute.value || (tag === heute.value && minute < jetzt.value);

    /** Frühester buchbarer Beginn an einem Tag (Viertelstunden-Raster) */
    const fruehestens = (tag: number) =>
        tag === heute.value ? Math.max(TAG_START, Math.ceil(jetzt.value / 15) * 15) : TAG_START;

    /** Klickposition (Anteil 0–1) auf einer Zeitleiste → Startminute im 30-Min-Raster */
    const klickMinute = (anteil: number, tag: number) =>
        Math.max(TAG_START + Math.floor((anteil * TAG_SPANNE) / 30) * 30, fruehestens(tag));

    const tagOptionen = (ab = 0) =>
        tage.value
            .map((d, i) => ({ value: i, label: d.kurz, sub: d.datum }))
            .filter((o) => o.value >= ab);

    const aktualisieren = () => (stand.value = zeitstand(new Date()));

    return {
        heute,
        jetzt,
        tage,
        kw,
        ersterTag,
        vorbei,
        fruehestens,
        klickMinute,
        tagOptionen,
        aktualisieren,
    };
}
