import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '~/types/database.types';

export type Profil = {
    name: string;
    rolle: 'mitarbeiter' | 'facility_management';
};

/** Query-Optionen fürs Profil; auch von der Middleware genutzt */
export const profilQuery = (supabase: SupabaseClient<Database>, id: string, email?: string) => ({
    key: ['profil', id],
    staleTime: 5 * 60_000,
    async query(): Promise<Profil> {
        const { data, error } = await supabase
            .from('profiles')
            .select('display_name, email, rolle')
            .eq('id', id)
            .maybeSingle();
        if (error) throw new Error(error.message);
        return {
            name: data?.display_name || data?.email || email || 'Unbekannt',
            rolle: data?.rolle === 'facility_management' ? 'facility_management' : 'mitarbeiter',
        };
    },
});

/** Profil des angemeldeten Nutzers (Name, Rolle) aus public.profiles */
export const useRolle = () => {
    const user = useSupabaseUser();
    const supabase = useSupabaseClient<Database>();
    const userId = computed(() => user.value?.sub ?? '');

    const { data: profil } = useQuery(() => ({
        ...profilQuery(supabase, userId.value, user.value?.email),
        enabled: !!userId.value,
    }));

    const istFacility = computed(() => profil.value?.rolle === 'facility_management');
    const name = computed(() => profil.value?.name ?? '');

    return { profil, istFacility, name, userId };
};
