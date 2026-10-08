export function useRolle() {
    const user = useSupabaseUser();
    // ponytail: Platzhalter – ohne gesetzte Rolle gilt Facility Management, damit die Verwaltung
    // sichtbar ist. Mit der Supabase-Anbindung Rolle aus app_metadata/profiles lesen und Default entfernen.
    const rolle = computed(
        () => (user.value?.app_metadata?.rolle as string | undefined) ?? 'facility_management',
    );
    const istFacility = computed(() => rolle.value === 'facility_management');
    const name = computed(() => {
        const m = user.value?.user_metadata ?? {};
        return String(m.display_name ?? m.full_name ?? m.name ?? user.value?.email ?? 'Unbekannt');
    });
    return { rolle, istFacility, name };
}
