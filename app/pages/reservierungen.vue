<script setup lang="ts">
useHead({ title: 'Meine Reservierungen · SensorTec Raumbuchung' });
const { reservierungen } = useBuchung();
const { name } = useRolle();

const meine = computed(() =>
    reservierungen.value
        .filter((r) => r.von === name.value)
        .toSorted((a, b) => a.tag - b.tag || a.start - b.start),
);
const anstehend = computed(() =>
    meine.value.filter((r) => r.tag > HEUTE || (r.tag === HEUTE && r.ende > JETZT)),
);
const vergangen = computed(() =>
    meine.value.filter((r) => !anstehend.value.includes(r)).toReversed(),
);

const gruppen = computed(() => {
    const tage = [...new Set(anstehend.value.map((r) => r.tag))];
    return tage.map((t) => ({
        label: t === HEUTE ? 'Heute' : t === HEUTE + 1 ? 'Morgen' : (TAGE[t]?.lang ?? ''),
        datum: `${TAGE[t]?.kurz} ${TAGE[t]?.datum}2026`,
        eintraege: anstehend.value.filter((r) => r.tag === t),
    }));
});
</script>

<template>
    <section class="max-w-270">
        <UiKicker>{{ name }}</UiKicker>
        <h1 class="mt-1 font-display text-h1 leading-tight font-semibold">Meine Reservierungen</h1>
        <p class="mt-1 text-muted">
            {{
                anstehend.length
                    ? `${anstehend.length} anstehende Reservierungen in KW 41`
                    : 'Keine anstehenden Reservierungen'
            }}
        </p>

        <div v-if="!anstehend.length" class="mt-6 border-t border-ink py-12">
            <p class="text-stat font-medium">Sie haben keine anstehenden Reservierungen.</p>
            <UiButton to="/raeume" class="mt-4">Freien Raum suchen</UiButton>
        </div>

        <section v-for="g in gruppen" :key="g.label" :aria-label="g.label">
            <h2 class="mt-8 flex items-baseline gap-2.5 border-b border-ink pb-2">
                <span class="font-display text-xl font-semibold tracking-caps uppercase">{{
                    g.label
                }}</span>
                <span class="font-mono text-label text-muted">{{ g.datum }}</span>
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
                <span class="font-mono text-label">diese Woche</span>
            </h2>
            <ul>
                <ReservierungEintrag v-for="r in vergangen" :key="r.id" :res="r" vergangen />
            </ul>
        </section>
    </section>
</template>
