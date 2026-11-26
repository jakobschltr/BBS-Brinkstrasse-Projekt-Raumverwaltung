<script setup lang="ts">
/**
 * Von/Bis als native Zeitfelder (Viertelstunden-Raster, 07:00–19:00) plus Dauer-Chips.
 * Ändert sich der Beginn, wandert das Ende mit derselben Dauer mit.
 */
defineProps<{ invalid?: boolean }>();
const von = defineModel<number>('von', { required: true });
const bis = defineModel<number>('bis', { required: true });

const DAUERN = [
    { min: 30, label: '30 Min' },
    { min: 60, label: '1 Std' },
    { min: 90, label: '1,5 Std' },
    { min: 120, label: '2 Std' },
] as const;

/** "HH:MM" → Minuten seit 00:00; undefined bei leer/unvollständig */
const minuten = (wert: string) => {
    const [, h, m] = /^(\d{2}):(\d{2})/.exec(wert) ?? [];
    return h && m ? Number(h) * 60 + Number(m) : undefined;
};

const neuerBeginn = (m: number) => {
    const dauer = Math.max(15, bis.value - von.value);
    von.value = m;
    bis.value = Math.min(m + dauer, TAG_ENDE);
};

// Beim Tippen feuert das Feld schon nach jeder Ziffer (z. B. "0" → 00:30). Deshalb hier nur
// gültige Werte übernehmen und das Feld nie überschreiben; gerundet wird erst beim Verlassen.
const tippeVon = (e: Event) => {
    const m = minuten((e.target as HTMLInputElement).value);
    if (m !== undefined && m >= TAG_START && m <= TAG_ENDE - 15) neuerBeginn(m);
};
const tippeBis = (e: Event) => {
    const m = minuten((e.target as HTMLInputElement).value);
    if (m !== undefined && m > TAG_START && m <= TAG_ENDE) bis.value = m;
};

/** Beim Verlassen: auf 15 Min runden, in den Tag begrenzen, Feld angleichen */
const raster = (m: number, min: number, max: number) =>
    Math.min(Math.max(Math.round(m / 15) * 15, min), max);

const verlasseVon = (e: Event) => {
    const feld = e.target as HTMLInputElement;
    const m = minuten(feld.value);
    const gerundet = m === undefined ? von.value : raster(m, TAG_START, TAG_ENDE - 15);
    if (gerundet !== von.value) neuerBeginn(gerundet);
    feld.value = zeit(von.value);
};
const verlasseBis = (e: Event) => {
    const feld = e.target as HTMLInputElement;
    const m = minuten(feld.value);
    if (m !== undefined) bis.value = raster(m, TAG_START + 15, TAG_ENDE);
    feld.value = zeit(bis.value);
};

const id = useId();
</script>

<template>
    <fieldset class="flex flex-col gap-2">
        <legend class="label-caps mb-1.5">Zeitraum</legend>
        <div class="flex items-center gap-2">
            <label class="flex-1">
                <span class="sr-only">Von</span>
                <input
                    type="time"
                    :value="zeit(von)"
                    min="07:00"
                    max="18:45"
                    step="900"
                    :aria-invalid="invalid || undefined"
                    :aria-describedby="id"
                    class="h-control w-full rounded-sm border bg-surface px-3 font-mono text-ink"
                    :class="{ 'border-danger': invalid, 'border-line': !invalid }"
                    @input="tippeVon"
                    @blur="verlasseVon"
                />
            </label>
            <span class="text-muted" aria-hidden="true">bis</span>
            <label class="flex-1">
                <span class="sr-only">Bis</span>
                <input
                    type="time"
                    :value="zeit(bis)"
                    min="07:15"
                    max="19:00"
                    step="900"
                    :aria-invalid="invalid || undefined"
                    :aria-describedby="id"
                    class="h-control w-full rounded-sm border bg-surface px-3 font-mono text-ink"
                    :class="{ 'border-danger': invalid, 'border-line': !invalid }"
                    @input="tippeBis"
                    @blur="verlasseBis"
                />
            </label>
        </div>
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="Dauer">
            <button
                v-for="d in DAUERN"
                :key="d.min"
                type="button"
                :aria-pressed="bis - von === d.min"
                :disabled="von + d.min > TAG_ENDE"
                class="min-h-control rounded-sm border px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
                :class="{
                    'border-ink bg-ink text-surface': bis - von === d.min,
                    'border-line bg-surface text-ink hover:border-ink': bis - von !== d.min,
                }"
                @click="bis = von + d.min"
            >
                {{ d.label }}
            </button>
        </div>
        <p :id class="sr-only">Zeiten zwischen 07:00 und 19:00 Uhr in Viertelstunden.</p>
    </fieldset>
</template>
