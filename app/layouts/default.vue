<script setup lang="ts">
const { laden: profilLaden } = useRolle();
const { laden } = useBuchung();

// ponytail: Daten werden beim Betreten der App geladen und danach lokal aktualisiert;
// Änderungen anderer Nutzer erscheinen nach Neuladen. Bei Bedarf Supabase Realtime ergänzen.
const { error, refresh, status } = await useAsyncData('daten', async () => {
    await profilLaden();
    const fehler = await laden();
    if (fehler) throw fehler;
    return true;
});
</script>

<template>
    <div class="min-h-screen">
        <AppHeader />
        <main class="mx-auto max-w-page p-8">
            <UiAlert v-if="error">
                Die Daten konnten nicht geladen werden.
                <button
                    type="button"
                    class="ml-2 font-semibold underline"
                    :disabled="status === 'pending'"
                    @click="refresh()"
                >
                    Erneut versuchen
                </button>
            </UiAlert>
            <slot v-else />
        </main>
        <ReservierungDialog />
    </div>
</template>
