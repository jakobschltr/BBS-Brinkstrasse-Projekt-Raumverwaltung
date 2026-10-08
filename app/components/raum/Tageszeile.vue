<script setup lang="ts">
import type { Raum } from '~/types/raum';

const { raum: r, tag } = defineProps<{ raum: Raum; tag: number }>();
const { imRaum, oeffneAb, bearbeite, istMeine, darfBearbeiten } = useBuchung();
const { heute, jetzt, klickMinute } = useZeit();

const res = computed(() => imRaum(r.id, tag));
const istHeute = computed(() => tag === heute.value);
// Tag komplett vorbei: früherer Tag oder heute nach Buchungsschluss
const tagVorbei = computed(
    () => tag < heute.value || (istHeute.value && jetzt.value >= TAG_ENDE - 15),
);
const buchbar = computed(() => r.aktiv && !tagVorbei.value);

const status = computed(() => {
    if (!r.aktiv) return { text: 'gesperrt', farbe: 'text-muted' };
    if (istHeute.value && jetzt.value < TAG_ENDE) {
        const laufend = res.value.find((x) => x.start <= jetzt.value && x.ende > jetzt.value);
        if (laufend) return { text: `belegt bis ${zeit(laufend.ende)}`, farbe: 'text-busy' };
        const naechste = res.value.find((x) => x.start > jetzt.value);
        return {
            text: `frei bis ${zeit(naechste ? naechste.start : TAG_ENDE)}`,
            farbe: 'text-free',
        };
    }
    const belegt = res.value.reduce((a, x) => a + x.ende - x.start, 0);
    return {
        text: `${stunden(TAG_SPANNE - belegt)} frei`,
        farbe: tagVorbei.value ? 'text-muted' : 'text-free',
    };
});

function klick(e: MouseEvent) {
    if (!buchbar.value) return;
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    oeffneAb(r.id, tag, klickMinute((e.clientX - b.left) / b.width, tag));
}
</script>

<template>
    <div class="grid-belegung grid h-11 items-center border-b border-line">
        <NuxtLink
            :to="`/raeume/${r.id}`"
            class="flex h-full flex-col justify-center pr-3 text-ink no-underline hover:text-primary"
        >
            <span class="truncate font-medium">{{ r.name }}</span>
            <span class="font-mono text-xs text-muted">{{ r.code }} · {{ r.kapazitaet }} P.</span>
        </NuxtLink>
        <span class="pr-2 font-mono text-xs" :class="status.farbe">{{ status.text }}</span>
        <div
            class="relative h-full"
            :class="[r.aktiv ? 'bg-free-bg' : 'bg-gesperrt', buchbar ? 'cursor-copy' : '']"
            :title="
                !r.aktiv
                    ? r.hinweis || 'Raum gesperrt'
                    : buchbar
                      ? 'Freie Zeit anklicken zum Reservieren'
                      : ''
            "
            @click="klick"
        >
            <div class="raster-x pointer-events-none absolute inset-0" />
            <div
                class="pointer-events-none absolute inset-y-0 left-0 bg-past"
                :style="{ width: tagVorbei ? '100%' : istHeute ? prozent(jetzt) : '0%' }"
            />
            <button
                v-for="x in res"
                :key="x.id"
                type="button"
                :title="`${zeit(x.start)}–${zeit(x.ende)} · ${x.titel} · ${x.von}`"
                class="absolute inset-y-1 flex flex-col justify-center overflow-hidden rounded-sm px-1.5 text-left text-xs leading-tight whitespace-nowrap text-surface"
                :class="[
                    istMeine(x) ? 'bg-primary' : 'bg-busy',
                    darfBearbeiten(x) ? '' : 'cursor-default',
                ]"
                :aria-disabled="!darfBearbeiten(x) || undefined"
                :style="{
                    left: prozent(x.start),
                    width: `calc(${((x.ende - x.start) / TAG_SPANNE) * 100}% - 2px)`,
                }"
                @click.stop="bearbeite(x)"
            >
                <span class="font-mono text-2xs opacity-85"
                    >{{ zeit(x.start) }}–{{ zeit(x.ende) }}</span
                >
                <span class="truncate font-medium">{{ x.titel }}</span>
            </button>
            <div
                v-if="istHeute"
                class="pointer-events-none absolute inset-y-0 w-0.5 bg-primary"
                :style="{ left: prozent(jetzt) }"
            />
        </div>
    </div>
</template>
