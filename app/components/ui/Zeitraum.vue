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
];

/** "HH:MM" → Minuten, auf 15 Min gerundet und auf [min, max] begrenzt; null bei leer/ungültig */
function minuten(wert: string, min: number, max: number) {
    const m = /^(\d{2}):(\d{2})/.exec(wert);
    if (!m) return null;
    const roh = Number(m[1]) * 60 + Number(m[2]);
    return Math.min(Math.max(Math.round(roh / 15) * 15, min), max);
}

function setzeVon(e: Event) {
    const feld = e.target as HTMLInputElement;
    const neu = minuten(feld.value, TAG_START, TAG_ENDE - 15);
    if (neu === null) return (feld.value = zeit(von.value));
    const dauer = Math.max(15, bis.value - von.value);
    von.value = neu;
    bis.value = Math.min(neu + dauer, TAG_ENDE);
    feld.value = zeit(neu);
}

function setzeBis(e: Event) {
    const feld = e.target as HTMLInputElement;
    const neu = minuten(feld.value, TAG_START + 15, TAG_ENDE);
    if (neu === null) return (feld.value = zeit(bis.value));
    bis.value = neu;
    feld.value = zeit(neu);
}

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
                    :class="invalid ? 'border-danger' : 'border-line'"
                    @change="setzeVon"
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
                    :class="invalid ? 'border-danger' : 'border-line'"
                    @change="setzeBis"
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
                :class="
                    bis - von === d.min
                        ? 'border-ink bg-ink text-surface'
                        : 'border-line bg-surface text-ink hover:border-ink'
                "
                @click="bis = von + d.min"
            >
                {{ d.label }}
            </button>
        </div>
        <p :id class="sr-only">Zeiten zwischen 07:00 und 19:00 Uhr in Viertelstunden.</p>
    </fieldset>
</template>
