export function useRolle() {
    const user = useSupabaseUser();
    // ponytail: Platzhalter – ohne gesetzte Rolle gilt Facility Management, damit die Verwaltung
    // sichtbar ist. Mit der Supabase-Anbindung Rolle aus app_metadata/profiles lesen und Default entfernen.
    const rolle = computed(
        () => (user.value?.app_metadata?.rolle as string | undefined) ?? 'facility_management',
    );
    const istFacility = computed(() => rolle.value === 'facility_management');
    const name = computed(
        () =>
            (user.value?.user_metadata?.full_name as string | undefined) ??
            (user.value?.user_metadata?.name as string | undefined) ??
            ICH,
    );
    return { rolle, istFacility, name };
}
