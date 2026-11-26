/**
 * Gewähltes Datum als ?date=YYYY-MM-DD in der URL (teil- und bookmarkbar).
 * Ungültige Werte fallen auf den ersten buchbaren Tag zurück, Wochenenden auf den folgenden Montag.
 */
export const useDatumParam = () => {
    const route = useRoute();
    const router = useRouter();
    const { ersterTag } = useZeit();

    return computed<Datum>({
        get() {
            const { date } = route.query;
            return typeof date === 'string' && istDatum(date) && !Number.isNaN(Date.parse(date))
                ? werktag(date)
                : ersterTag.value;
        },
        set(d) {
            // replace statt push: Datumswechsel sollen den Zurück-Button nicht fluten
            router.replace({
                query: { ...route.query, date: d === ersterTag.value ? undefined : d },
            });
        },
    });
};
