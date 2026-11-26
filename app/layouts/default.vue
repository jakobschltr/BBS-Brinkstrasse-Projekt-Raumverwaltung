<script setup lang="ts">
import type { Database } from '~/types/database.types';
import type { Reservierung } from '~/types/raum';

type ReservierungZeile = Database['public']['Tables']['reservierungen']['Row'];

const supabase = useSupabaseClient<Database>();
const cache = useQueryCache();
const { raeumeAbfrage, reservierungenAbfrage } = useBuchung();

const fehler = computed(() => raeumeAbfrage.error.value ?? reservierungenAbfrage.error.value);
const laedt = computed(
    () => raeumeAbfrage.isLoading.value || reservierungenAbfrage.isLoading.value,
);
const erneut = () => Promise.all([raeumeAbfrage.refetch(), reservierungenAbfrage.refetch()]);

// Live-Aktualisierung: Buchungen anderer erscheinen sofort (RLS gilt auch für Realtime)
onMounted(() => {
    const kanal = supabase
        .channel('raumbuchung')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'reservierungen' }, (p) => {
            cache.setQueryData<Reservierung[]>(RESERVIERUNGEN_KEY, (alt = []) => {
                if (p.eventType === 'DELETE') return alt.filter((r) => r.id !== p.old.id);
                const neu = ausZeile(p.new as ReservierungZeile);
                return [...alt.filter((r) => r.id !== neu.id), neu];
            });
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'raeume' }, () =>
            cache.invalidateQueries({ key: RAEUME_KEY }),
        )
        .subscribe();
    onBeforeUnmount(() => supabase.removeChannel(kanal));
});
</script>

<template>
    <div class="min-h-screen">
        <AppHeader />
        <main class="mx-auto max-w-page p-8">
            <UiAlert v-if="fehler">
                Die Daten konnten nicht geladen werden.
                <button
                    type="button"
                    class="ml-2 font-semibold underline"
                    :disabled="laedt"
                    @click="erneut"
                >
                    Erneut versuchen
                </button>
            </UiAlert>
            <slot v-else />
        </main>
        <ReservierungDialog />
        <ReservierungAnsicht />
    </div>
</template>
