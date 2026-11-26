<script setup lang="ts">
useHead({ title: 'Meine Reservierungen · SensorTec Raumbuchung' });
const { reservierungen, istMeine } = useBuchung();
const { name } = useRolle();
const { heute, vorbei } = useZeit();

const meine = computed(() =>
    reservierungen.value
        .filter(istMeine)
        .toSorted((a, b) => a.datum.localeCompare(b.datum) || a.start - b.start),
);
// Laufende Termine zählen noch als anstehend (stornierbar)
const anstehend = computed(() => meine.value.filter((r) => !vorbei(r.datum, r.ende)));
const vergangen = computed(() => meine.value.filter((r) => vorbei(r.datum, r.ende)).toReversed());

const gruppen = computed(() =>
    [...new Set(anstehend.value.map((r) => r.datum))].map((d) => {
        const { kurz, lang, datum: tagMonat, jahr } = tagInfo(d);
        const relativ = { [heute.value]: 'Heute', [plusTage(heute.value, 1)]: 'Morgen' };
        return {
            datum: d,
            label: relativ[d] ?? lang,
            anzeige: `${kurz} ${tagMonat}${jahr}`,
            eintraege: anstehend.value.filter((r) => r.datum === d),
        };
    }),
);
</script>

<template>
    <section class="max-w-270">
        <UiKicker>{{ name }}</UiKicker>
        <h1 class="mt-1 font-display text-h1 leading-tight font-semibold">Meine Reservierungen</h1>
        <p class="mt-1 text-muted">
            {{
                anstehend.length
                    ? `${anstehend.length} anstehende ${anstehend.length === 1 ? 'Reservierung' : 'Reservierungen'}`
                    : 'Keine anstehenden Reservierungen'
            }}
        </p>

        <div v-if="!anstehend.length" class="mt-6 border-t border-ink py-12">
            <p class="text-stat font-medium">Sie haben keine anstehenden Reservierungen.</p>
            <UiButton to="/raeume" class="mt-4">Freien Raum suchen</UiButton>
        </div>

        <section v-for="g in gruppen" :key="g.datum" :aria-label="g.label">
            <h2 class="mt-8 flex items-baseline gap-2.5 border-b border-ink pb-2">
                <span class="font-display text-xl font-semibold tracking-caps uppercase">{{
                    g.label
                }}</span>
                <span class="font-mono text-label text-muted">{{ g.anzeige }}</span>
            </h2>
            <ul>
                <ReservierungEintrag v-for="r in g.eintraege" :key="r.id" :res="r" />
            </ul>
        </section>

        <section v-if="vergangen.length" aria-label="Vergangen">
            <h2 class="mt-8 flex items-baseline gap-2.5 border-b border-ink pb-2 text-muted">
                <span class="font-display text-xl font-semibold tracking-caps uppercase"
                    >Vergangen</span
                >
                <span class="font-mono text-label">letzte 8 Wochen</span>
            </h2>
            <ul>
                <ReservierungEintrag v-for="r in vergangen" :key="r.id" :res="r" vergangen />
            </ul>
        </section>
    </section>
</template>
