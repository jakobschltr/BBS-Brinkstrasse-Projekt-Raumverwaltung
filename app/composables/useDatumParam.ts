/**
 * Gewähltes Datum als ?date=YYYY-MM-DD in der URL (teil- und bookmarkbar).
 * Ungültige Werte fallen auf den ersten buchbaren Tag zurück, Wochenenden auf den folgenden Montag.
 */
export function useDatumParam() {
    const route = useRoute();
    const router = useRouter();
    const { ersterTag } = useZeit();

    return computed<Datum>({
        get() {
            const d = route.query.date;
            return typeof d === 'string' &&
                /^\d{4}-\d{2}-\d{2}$/.test(d) &&
                !Number.isNaN(Date.parse(d))
                ? werktag(d)
                : ersterTag.value;
        },
        set(d) {
            // replace statt push: Datumswechsel sollen den Zurück-Button nicht fluten
            router.replace({
                query: { ...route.query, date: d === ersterTag.value ? undefined : d },
            });
        },
    });
}
