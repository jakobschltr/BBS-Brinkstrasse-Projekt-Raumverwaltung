/**
 * Heutiges Datum und Uhrzeit (deutsche Zeit). Wird pro Request auf dem Server berechnet und
 * per useState an den Browser übergeben (keine Hydration-Abweichung); app.vue aktualisiert minütlich.
 */
export const useZeit = () => {
    const stand = useState('zeitstand', () => zeitstand(new Date()));

    const heute = computed(() => stand.value.heute);
    const jetzt = computed(() => stand.value.jetzt);

    /** Liegt der Zeitpunkt vor jetzt? */
    const vorbei = (datum: Datum, minute: number) =>
        datum < heute.value || (datum === heute.value && minute < jetzt.value);

    /** Kein Beginn mehr möglich (früherer Tag oder heute nach 18:45) */
    const tagVorbei = (datum: Datum) => vorbei(datum, TAG_ENDE - 15);

    /** Erster Tag, an dem noch gebucht werden kann */
    const ersterTag = computed(() =>
        werktag(tagVorbei(heute.value) ? plusTage(heute.value, 1) : heute.value),
    );

    /** Frühester buchbarer Beginn an einem Tag (Viertelstunden-Raster) */
    const fruehestens = (datum: Datum) =>
        datum === heute.value ? Math.max(TAG_START, Math.ceil(jetzt.value / 15) * 15) : TAG_START;

    /** Klickposition (Anteil 0–1) auf einer Zeitleiste → Startminute im 30-Min-Raster */
    const klickMinute = (anteil: number, datum: Datum) =>
        Math.max(TAG_START + Math.floor((anteil * TAG_SPANNE) / 30) * 30, fruehestens(datum));

    const aktualisieren = () => (stand.value = zeitstand(new Date()));

    return { heute, jetzt, vorbei, tagVorbei, ersterTag, fruehestens, klickMinute, aktualisieren };
};
