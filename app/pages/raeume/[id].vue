<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const { raeume, raum, oeffneDialog, raeumeAbfrage } = useBuchung();
const woche = useDatumParam();
const { tagVorbei } = useZeit();

const r = computed(() => raum(Number(route.params.id)));
// Unbekannte ID → 404, erst nachdem die Räume geladen sind (auch beim Wechsel zwischen Räumen)
await raeumeAbfrage.refresh();
if (!r.value) throw createError({ statusCode: 404, statusMessage: 'Raum nicht gefunden' });
watch(r, (x) => x || showError({ statusCode: 404, statusMessage: 'Raum nicht gefunden' }));
useHead({ title: () => `${r.value?.name ?? 'Raum'} · SensorTec Raumbuchung` });

const raumOptionen = computed(() =>
    raeume.value
        .toSorted((a, b) => a.code.localeCompare(b.code))
        .map((x) => ({ value: x.id, label: `${x.name} · ${x.code} · ${x.kapazitaet} P.` })),
);

const angaben = computed(() =>
    r.value
        ? [
              { l: 'Standort', v: standort(r.value), farbe: 'text-ink' },
              { l: 'Kapazität', v: `${r.value.kapazitaet} Personen`, farbe: 'text-ink' },
              { l: 'Ausstattung', v: r.value.ausstattung.join(', '), farbe: 'text-ink' },
              {
                  l: 'Status',
                  v: r.value.aktiv
                      ? 'buchbar'
                      : ['gesperrt', r.value.hinweis].filter(Boolean).join(' · '),
                  farbe: r.value.aktiv ? 'text-free' : 'text-danger',
              },
          ]
        : [],
);

// Gewählte Woche übernehmen, solange der Tag noch buchbar ist
const reservieren = () => {
    if (!r.value) return;
    oeffneDialog({
        raumId: r.value.id,
        datum: tagVorbei(woche.value) ? undefined : woche.value,
    });
};

// Direkt aufgerufen (kein Verlauf in der App): zur Raumsuche statt aus der App heraus
const zurueck = () => {
    if (!window.history.state?.back) return navigateTo('/raeume');
    router.back();
};
</script>

<template>
    <section v-if="r">
        <button
            type="button"
            class="inline-flex min-h-8 items-center gap-1 text-sm text-primary hover:text-ink"
            @click="zurueck"
        >
            <Icon name="lucide:arrow-left" /> Zurück
        </button>
        <div class="mt-2 flex flex-wrap items-end justify-between gap-6">
            <div>
                <div class="font-mono text-sm text-muted">{{ r.code }}</div>
                <h1 class="mt-1 font-display text-detail leading-tight font-semibold">
                    {{ r.name }}
                </h1>
            </div>
            <div class="flex flex-wrap items-end gap-3">
                <UiSelect
                    :model-value="r.id"
                    label="Raum wechseln"
                    hide-label
                    :options="raumOptionen"
                    class="min-w-65"
                    @update:model-value="
                        navigateTo(
                            { path: `/raeume/${$event}`, query: route.query },
                            { replace: true },
                        )
                    "
                />
                <UiButton :disabled="!r.aktiv" @click="reservieren">Reservieren</UiButton>
            </div>
        </div>

        <dl class="grid-angaben mt-8 mb-12 grid gap-6 border-t border-ink pt-4">
            <div v-for="a in angaben" :key="a.l">
                <dt class="label-caps">{{ a.l }}</dt>
                <dd class="mt-1 text-lg" :class="a.farbe">{{ a.v }}</dd>
            </div>
        </dl>

        <div class="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 class="font-display text-2xl font-semibold">
                Wochenbelegung
                <span class="font-mono text-sm font-normal text-muted"
                    >KW {{ kalenderwoche(woche) }} · {{ tagInfo(montagVon(woche)).datum }}–{{
                        tagInfo(plusTage(montagVon(woche), 4)).datum
                    }}{{ tagInfo(plusTage(montagVon(woche), 4)).jahr }}</span
                >
            </h2>
            <UiDatumswahl v-model="woche" :tage="false" />
        </div>
        <RaumWochenraster :raum="r" :montag="montagVon(woche)" />
        <p class="mt-3 text-label text-muted">Freie Zeit anklicken, um zu reservieren.</p>
    </section>
</template>
