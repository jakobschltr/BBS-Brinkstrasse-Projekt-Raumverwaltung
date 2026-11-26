<script setup lang="ts">
import type { Reservierung } from '~/types/raum';

const { res: r, vergangen } = defineProps<{ res: Reservierung; vergangen?: boolean }>();
const { raum, bearbeite, storniere } = useBuchung();
const rm = computed(() => raum(r.raumId));
const bestaetigen = ref(false);
</script>

<template>
    <li
        class="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line py-4"
        :class="{ 'text-muted': vergangen, 'text-ink': !vergangen }"
    >
        <span class="min-w-37.5 font-mono text-xl">{{ zeit(r.start) }}–{{ zeit(r.ende) }}</span>
        <div class="min-w-0 flex-1 basis-80">
            <div class="text-lg font-semibold">{{ r.titel }}</div>
            <div v-if="rm" class="mt-0.5 text-sm text-muted">
                {{ rm.name }} · {{ rm.code }} · {{ standort(rm) }}
            </div>
        </div>
        <div v-if="!vergangen && !bestaetigen" class="flex gap-2">
            <UiButton variant="secondary" @click="bearbeite(r)">Ändern</UiButton>
            <UiButton variant="danger-link" @click="bestaetigen = true">Stornieren</UiButton>
        </div>
        <div
            v-if="bestaetigen"
            role="alert"
            class="flex items-center gap-3 rounded-sm bg-danger-bg py-1 pr-1 pl-3"
        >
            <span class="text-sm text-danger">Reservierung wirklich stornieren?</span>
            <UiButton variant="danger" @click="storniere(r.id)">Stornieren</UiButton>
            <UiButton variant="ghost" class="px-3.5" @click="bestaetigen = false"
                >Behalten</UiButton
            >
        </div>
    </li>
</template>
