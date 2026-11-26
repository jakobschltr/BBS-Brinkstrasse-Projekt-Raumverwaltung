<script setup lang="ts">
type Anbieter = 'github' | 'google';

definePageMeta({ layout: false });
useHead({ title: 'Anmelden · SensorTec Raumbuchung' });

const supabase = useSupabaseClient();
const user = useSupabaseUser();
const { heute, jetzt } = useZeit();
const standText = computed(() => `${tagLang(heute.value)} · ${zeit(jetzt.value)}`);

const fehler = ref('');
const laedt = ref<Anbieter>();

watch(user, (u) => u && navigateTo(zielNachLogin(), { replace: true }), { immediate: true });

// Anzahl freier Räume je Gebäude; per RPC, weil ohne Anmeldung keine Raumdaten lesbar sind
const { data: freie } = await useAsyncData('freie-raeume', async () => {
    const { data } = await supabase.rpc('freie_raeume_jetzt');
    return data ?? [];
});
const stand = computed(() =>
    (freie.value ?? []).map((z) => ({
        label: `Gebäude ${z.gebaeude}`,
        frei: String(z.frei).padStart(2, '0'),
        gesamt: String(z.gesamt).padStart(2, '0'),
    })),
);

const mitAnbieter = async (provider: Anbieter) => {
    fehler.value = '';
    laedt.value = provider;
    const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
        fehler.value = 'Die Anmeldung beim Anbieter ist fehlgeschlagen. Bitte erneut versuchen.';
        laedt.value = undefined;
    }
};
</script>

<template>
    <div class="flex min-h-screen flex-wrap">
        <main
            class="flex max-w-120 flex-1 basis-95 flex-col gap-16 border-r border-line bg-surface p-12"
        >
            <AppLogo large />
            <div class="flex flex-col gap-6">
                <div>
                    <h1 class="font-display text-hero leading-tight font-semibold">Anmelden</h1>
                    <p class="mt-2 text-muted">Mit Ihrem GitHub- oder Google-Konto.</p>
                </div>
                <UiAlert v-if="fehler">{{ fehler }}</UiAlert>
                <UiButton
                    class="min-h-12 text-base"
                    :disabled="!!laedt"
                    @click="mitAnbieter('github')"
                >
                    <Icon name="simple-icons:github" />
                    {{ laedt === 'github' ? 'Weiterleitung …' : 'Mit GitHub anmelden' }}
                </UiButton>
                <UiButton
                    variant="secondary"
                    class="min-h-12 text-base"
                    :disabled="!!laedt"
                    @click="mitAnbieter('google')"
                >
                    <Icon name="simple-icons:google" />
                    {{ laedt === 'google' ? 'Weiterleitung …' : 'Mit Google anmelden' }}
                </UiButton>
            </div>
            <p class="mt-auto text-sm text-muted">
                Probleme bei der Anmeldung: IT-Service, Durchwahl
                <span class="font-mono">-250</span>
            </p>
        </main>
        <aside
            class="flex flex-1 basis-105 flex-col justify-end gap-6 p-12"
            aria-label="Aktuelle Raumverfügbarkeit"
        >
            <UiKicker>Stand {{ standText }}</UiKicker>
            <dl class="flex max-w-140 flex-col">
                <div
                    v-for="s in stand"
                    :key="s.label"
                    class="flex items-baseline justify-between gap-6 border-t border-line py-4"
                >
                    <dt class="text-xl font-medium">{{ s.label }}</dt>
                    <dd class="flex items-baseline gap-2">
                        <span class="font-mono text-hero text-free">{{ s.frei }}</span>
                        <span class="font-mono text-muted">/ {{ s.gesamt }} frei</span>
                    </dd>
                </div>
            </dl>
        </aside>
    </div>
</template>
