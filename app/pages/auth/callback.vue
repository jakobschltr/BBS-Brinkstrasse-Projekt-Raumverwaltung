<script setup lang="ts">
definePageMeta({ layout: false });
useHead({ title: 'Anmeldung · SensorTec Raumbuchung' });

const user = useSupabaseUser();
const route = useRoute();
// Supabase tauscht den PKCE-Code automatisch; sobald der Nutzer da ist, weiter.
watch(user, (u) => u && navigateTo(zielNachLogin(), { replace: true }), { immediate: true });
const fehler = computed(() => route.query.error_description as string | undefined);
</script>

<template>
    <main class="grid min-h-screen place-items-center p-12">
        <div class="flex max-w-120 flex-col gap-6">
            <AppLogo large />
            <UiAlert v-if="fehler">{{ fehler }}</UiAlert>
            <p v-else class="text-muted" aria-live="polite">Anmeldung wird abgeschlossen …</p>
            <UiButton v-if="fehler" to="/login" variant="secondary">Zurück zur Anmeldung</UiButton>
        </div>
    </main>
</template>
