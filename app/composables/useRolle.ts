interface Profil {
    id: string;
    name: string;
    rolle: 'mitarbeiter' | 'facility_management';
}

/** Profil des angemeldeten Nutzers (Name, Rolle) aus public.profiles */
export function useRolle() {
    const user = useSupabaseUser();
    const supabase = useSupabaseClient();
    const profil = useState<Profil | null>('profil', () => null);

    async function laden() {
        const id = user.value?.sub;
        if (!id) return (profil.value = null);
        if (profil.value?.id === id) return profil.value;
        const { data } = await supabase
            .from('profiles')
            .select('display_name, email, rolle')
            .eq('id', id)
            .maybeSingle();
        return (profil.value = {
            id,
            name: data?.display_name || data?.email || user.value?.email || 'Unbekannt',
            rolle: data?.rolle === 'facility_management' ? 'facility_management' : 'mitarbeiter',
        });
    }

    const istFacility = computed(() => profil.value?.rolle === 'facility_management');
    const name = computed(() => profil.value?.name ?? '');
    const userId = computed(() => user.value?.sub ?? '');

    return { profil, laden, istFacility, name, userId };
}
