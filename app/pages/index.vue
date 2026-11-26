<script setup lang="ts">
import type { Gebaeude } from '~/types/raum';

useHead({ title: 'Belegung · SensorTec Raumbuchung' });
const { raeume, reservierungen, belegtJetzt } = useBuchung();
const { heute, jetzt, tagVorbei } = useZeit();

const datum = useDatumParam();
const gebaeude = ref<'Alle' | Gebaeude>('Alle');
const istHeute = computed(() => datum.value === heute.value);

const gruppen = computed(() =>
    (['A', 'B'] as const satisfies Gebaeude[])
        .filter((b) => gebaeude.value === 'Alle' || gebaeude.value === b)
        .map((b) => ({
            b,
            raeume: raeume.value
                .filter((r) => r.gebaeude === b)
                .toSorted((x, y) => x.code.localeCompare(y.code)),
        })),
);

const zusammenfassung = computed(() => {
    const aktiv = raeume.value.filter((r) => r.aktiv);
    if (istHeute.value)
        return `${aktiv.filter((r) => !belegtJetzt(r.id)).length} von ${aktiv.length} Räumen jetzt frei · Stand ${zeit(jetzt.value)} Uhr`;
    const anzahl = reservierungen.value.filter((x) => x.datum === datum.value).length;
    return `${anzahl} Reservierungen in ${aktiv.length} Räumen${tagVorbei(datum.value) ? ' · vergangen' : ''}`;
});
</script>

<template>
    <section aria-labelledby="titel">
        <div class="mb-6 flex flex-wrap items-end justify-between gap-6">
            <div>
                <UiKicker>Belegungsübersicht</UiKicker>
                <h1 id="titel" class="mt-1 font-display text-h1 leading-tight font-semibold">
                    {{ tagLang(datum) }}{{ istHeute ? ' · heute' : '' }}
                </h1>
                <p class="mt-1 text-muted">{{ zusammenfassung }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-4">
                <UiDatumswahl v-model="datum" />
                <UiSegmented
                    v-model="gebaeude"
                    label="Gebäude"
                    :options="[
                        { value: 'Alle', label: 'Alle' },
                        { value: 'A', label: 'Gebäude A' },
                        { value: 'B', label: 'Gebäude B' },
                    ]"
                />
            </div>
        </div>

        <RaumLegende />

        <div class="overflow-x-auto border-t border-ink">
            <div class="min-w-245">
                <div class="grid-belegung grid h-8 items-end border-b border-line">
                    <span class="label-caps pb-1.5">Raum</span>
                    <span class="label-caps pb-1.5">{{ istHeute ? 'Jetzt' : 'Tag gesamt' }}</span>
                    <div class="relative h-full" aria-hidden="true">
                        <span
                            v-for="h in STUNDEN"
                            :key="h"
                            class="absolute bottom-1.5 border-l border-line pl-1 font-mono text-xs text-muted"
                            :style="{ left: prozent(h * 60) }"
                            >{{ String(h).padStart(2, '0') }}</span
                        >
                    </div>
                </div>
                <template v-for="g in gruppen" :key="g.b">
                    <h2
                        class="border-b border-line pt-5 pb-2 font-display text-base font-semibold tracking-caps uppercase"
                    >
                        Gebäude {{ g.b }}
                        <span
                            class="font-mono text-xs font-normal tracking-normal text-muted normal-case"
                        >
                            {{ g.raeume.length }} Räume
                        </span>
                    </h2>
                    <RaumTageszeile v-for="r in g.raeume" :key="r.id" :raum="r" :datum />
                </template>
            </div>
        </div>
    </section>
</template>
