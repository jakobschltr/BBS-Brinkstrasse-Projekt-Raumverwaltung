<script setup lang="ts">
import type { Raum } from '~/types/raum';

const { raum: r } = defineProps<{ raum: Raum }>();
const { imRaum, oeffneAb, bearbeite, istMeine, darfBearbeiten } = useBuchung();
const { heute, jetzt, tage, klickMinute } = useZeit();

const tagVorbei = (tag: number) =>
    tag < heute.value || (tag === heute.value && jetzt.value >= TAG_ENDE - 15);

function klick(e: MouseEvent, tag: number) {
    if (!r.aktiv || tagVorbei(tag)) return;
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    oeffneAb(r.id, tag, klickMinute((e.clientY - b.top) / b.height, tag));
}
</script>

<template>
    <div class="overflow-x-auto">
        <div class="grid-woche grid min-w-190">
            <div />
            <div
                v-for="(t, i) in tage"
                :key="t.kurz"
                class="flex items-baseline gap-2 border-b border-ink p-2"
                :class="i === heute ? 'text-primary' : 'text-ink'"
            >
                <span class="font-display text-base font-semibold tracking-caps uppercase">{{
                    t.kurz
                }}</span>
                <span class="font-mono text-xs">{{ t.datum }}</span>
            </div>
            <div class="relative h-144" aria-hidden="true">
                <span
                    v-for="h in STUNDEN"
                    :key="h"
                    class="absolute right-2 -translate-y-1/2 font-mono text-xs text-muted"
                    :style="{ top: prozent(h * 60) }"
                    >{{ String(h).padStart(2, '0') }}:00</span
                >
            </div>
            <div
                v-for="(t, i) in tage"
                :key="t.kurz"
                class="relative h-144 border-l border-line"
                :class="[
                    r.aktiv ? 'bg-free-bg' : 'bg-gesperrt',
                    r.aktiv && !tagVorbei(i) ? 'cursor-copy' : '',
                ]"
                @click="klick($event, i)"
            >
                <div class="raster-y pointer-events-none absolute inset-0" />
                <div
                    class="pointer-events-none absolute inset-x-0 top-0 bg-past"
                    :style="{ height: tagVorbei(i) ? '100%' : i === heute ? prozent(jetzt) : '0%' }"
                />
                <button
                    v-for="x in imRaum(r.id, i)"
                    :key="x.id"
                    type="button"
                    :title="`${x.titel} · ${x.von}`"
                    class="absolute inset-x-1 flex flex-col gap-px overflow-hidden rounded-sm px-2 py-1 text-left text-surface"
                    :class="[
                        istMeine(x) ? 'bg-primary' : 'bg-busy',
                        darfBearbeiten(x) ? '' : 'cursor-default',
                    ]"
                    :aria-disabled="!darfBearbeiten(x) || undefined"
                    :style="{
                        top: prozent(x.start),
                        height: `calc(${((x.ende - x.start) / TAG_SPANNE) * 100}% - 2px)`,
                    }"
                    @click.stop="bearbeite(x)"
                >
                    <span class="font-mono text-2xs opacity-85"
                        >{{ zeit(x.start) }}–{{ zeit(x.ende) }}</span
                    >
                    <span class="text-label leading-tight font-medium">{{ x.titel }}</span>
                    <span class="text-xs opacity-80">{{ x.von }}</span>
                </button>
                <div
                    v-if="i === heute"
                    class="pointer-events-none absolute inset-x-0 h-0.5 bg-primary"
                    :style="{ top: prozent(jetzt) }"
                />
            </div>
        </div>
    </div>
</template>
