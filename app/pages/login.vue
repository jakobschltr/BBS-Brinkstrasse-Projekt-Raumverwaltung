<script setup lang="ts">
definePageMeta({ layout: false });
useHead({ title: 'Anmelden · SensorTec Raumbuchung' });

const supabase = useSupabaseClient();
const user = useSupabaseUser();
const { raeume, belegtJetzt } = useBuchung();
const { heute, jetzt, tage } = useZeit();
const standText = computed(() => {
    const t = tage.value[heute.value];
    return `${t ? `${t.lang}, ${t.datum}${t.jahr}` : 'Wochenende'} · ${zeit(jetzt.value)}`;
});

const fehler = ref('');
const laedt = ref<'github' | 'google' | null>(null);

watch(user, (u) => u && navigateTo(zielNachLogin(), { replace: true }), { immediate: true });

const stand = computed(() =>
    (['A', 'B'] as const).map((b) => {
        const aktiv = raeume.value.filter((r) => r.gebaeude === b && r.aktiv);
        return {
            label: `Gebäude ${b}`,
            frei: String(aktiv.filter((r) => !belegtJetzt(r.id)).length).padStart(2, '0'),
            gesamt: String(aktiv.length).padStart(2, '0'),
        };
    }),
);

async function mitAnbieter(provider: 'github' | 'google') {
    fehler.value = '';
    laedt.value = provider;
    const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
        fehler.value = 'Die Anmeldung beim Anbieter ist fehlgeschlagen. Bitte erneut versuchen.';
        laedt.value = null;
    }
}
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
