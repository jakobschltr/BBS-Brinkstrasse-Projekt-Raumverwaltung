/** Liefert die vor dem Login aufgerufene Seite (vom Supabase-Modul im Cookie gemerkt) und löscht sie. */
export const zielNachLogin = () => {
    const pfad = useSupabaseCookieRedirect().pluck();
    // Nur interne Pfade zulassen, sonst wäre ein manipuliertes Cookie ein Open Redirect
    return pfad?.startsWith('/') && !pfad.startsWith('//') ? pfad : '/';
};
