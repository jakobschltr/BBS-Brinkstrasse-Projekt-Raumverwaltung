<script setup lang="ts">
import type { Raum } from '~/types/raum';

const e = defineModel<Raum>({ required: true });
const emit = defineEmits<{ speichern: []; abbrechen: [] }>();

const toggle = (x: string) => {
    const { ausstattung } = e.value;
    e.value.ausstattung = ausstattung.includes(x)
        ? ausstattung.filter((y) => y !== x)
        : [...ausstattung, x];
};
</script>

<template>
    <UiCard class="mt-6">
        <h2 class="mb-4 font-display text-title font-semibold">
            {{ e.id ? `Raum bearbeiten · ${e.code}` : 'Neuen Raum anlegen' }}
        </h2>
        <form class="grid grid-felder gap-x-6 gap-y-4" @submit.prevent="emit('speichern')">
            <UiInput v-model="e.name" label="Name" required class="col-span-2" />
            <UiInput v-model="e.code" label="Raumnummer" required mono />
            <UiInput
                v-model.number="e.kapazitaet"
                label="Kapazität (Personen)"
                type="number"
                min="1"
                mono
            />
            <UiSegmented
                v-model="e.gebaeude"
                label="Gebäude"
                show-label
                stretch
                :options="[
                    { value: 'A', label: 'A' },
                    { value: 'B', label: 'B' },
                ]"
            />
            <UiSelect
                v-model="e.etage"
                label="Etage"
                :options="['EG', '1. OG', '2. OG', '3. OG'].map((v) => ({ value: v, label: v }))"
            />
            <fieldset class="col-span-full flex flex-col gap-1.5">
                <legend class="label-caps mb-1.5">Ausstattung</legend>
                <div class="flex flex-wrap gap-2">
                    <button
                        v-for="x in Object.keys(AUSSTATTUNG)"
                        :key="x"
                        type="button"
                        :aria-pressed="e.ausstattung.includes(x)"
                        class="min-h-control rounded-sm border px-3.5 font-medium"
                        :class="{
                            'border-ink bg-ink text-surface': e.ausstattung.includes(x),
                            'border-line bg-surface text-ink': !e.ausstattung.includes(x),
                        }"
                        @click="toggle(x)"
                    >
                        {{ x }}
                    </button>
                </div>
            </fieldset>
            <UiSegmented
                v-model="e.aktiv"
                label="Status"
                show-label
                stretch
                :options="[
                    { value: true, label: 'Buchbar' },
                    { value: false, label: 'Gesperrt' },
                ]"
            />
            <UiInput v-model="e.hinweis" label="Hinweis (z. B. Sperrgrund)" class="col-span-2" />
            <div class="col-span-full mt-2 flex gap-3">
                <UiButton type="submit">Speichern</UiButton>
                <UiButton variant="ghost" @click="emit('abbrechen')">Abbrechen</UiButton>
            </div>
        </form>
    </UiCard>
</template>
