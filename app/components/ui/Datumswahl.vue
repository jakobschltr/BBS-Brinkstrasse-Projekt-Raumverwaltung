<script setup lang="ts">
/** Wochen-Pfeile, Tage Mo–Fr (optional), Datepicker und "Heute". Wochenenden springen auf Montag. */
const { tage = true } = defineProps<{ tage?: boolean }>();
const datum = defineModel<Datum>({ required: true });
const { ersterTag } = useZeit();

const woche = computed(() => arbeitswoche(montagVon(datum.value)));
const tagOptionen = computed(() =>
    woche.value.map((d) => {
        const { kurz, datum: tagMonat } = tagInfo(d);
        return { value: d, label: kurz, sub: tagMonat };
    }),
);

const setze = (d: string) => {
    // Leeres Feld (Datepicker gelöscht) ignorieren, Wochenende auf den folgenden Montag
    if (istDatum(d)) datum.value = werktag(d);
};
</script>

<template>
    <div class="flex flex-wrap items-center gap-2">
        <button
            type="button"
            class="grid size-control place-items-center border border-line bg-surface hover:border-ink"
            aria-label="Vorherige Woche"
            @click="datum = plusTage(datum, -7)"
        >
            <Icon name="lucide:chevron-left" />
        </button>
        <UiSegmented v-if="tage" v-model="datum" label="Tag" :options="tagOptionen" />
        <span v-else class="min-w-24 text-center font-mono text-sm"
            >KW {{ kalenderwoche(datum) }}</span
        >
        <button
            type="button"
            class="grid size-control place-items-center border border-line bg-surface hover:border-ink"
            aria-label="Nächste Woche"
            @click="datum = plusTage(datum, 7)"
        >
            <Icon name="lucide:chevron-right" />
        </button>
        <UiInput
            :model-value="datum"
            label="Datum wählen"
            hide-label
            type="date"
            mono
            class="ml-2"
            @update:model-value="setze(String($event))"
        />
        <UiButton
            v-if="!woche.includes(ersterTag) || (tage && datum !== ersterTag)"
            variant="ghost"
            class="px-3"
            @click="datum = ersterTag"
        >
            Heute
        </UiButton>
    </div>
</template>
