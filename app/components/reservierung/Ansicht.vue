<script setup lang="ts">
/** Details eines Termins, den man nicht bearbeiten darf (fremde Buchung) */
const { ansicht: r, raum } = useBuchung();
const rm = computed(() => r.value && raum(r.value.raumId));
</script>

<template>
    <UiModal v-if="r" kicker="Reservierung" :title="r.titel" @close="r = undefined">
        <template #meta>
            <div class="mt-1 font-mono text-label text-muted">
                {{ tagLang(r.datum) }} · {{ zeit(r.start) }}–{{ zeit(r.ende) }} Uhr
            </div>
        </template>
        <dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4">
            <div class="col-span-2">
                <dt class="label-caps">Raum</dt>
                <dd class="mt-1">
                    {{ rm?.name }}
                    <span class="font-mono text-label text-muted"
                        >{{ rm?.code }} · {{ rm && standort(rm) }}</span
                    >
                </dd>
            </div>
            <div>
                <dt class="label-caps">Gebucht von</dt>
                <dd class="mt-1">{{ r.von || 'Unbekannt' }}</dd>
            </div>
            <div>
                <dt class="label-caps">Teilnehmende</dt>
                <dd class="mt-1 font-mono">{{ r.personen }}</dd>
            </div>
            <div v-if="r.beschreibung" class="col-span-2">
                <dt class="label-caps">Beschreibung</dt>
                <dd class="mt-1 whitespace-pre-line">{{ r.beschreibung }}</dd>
            </div>
        </dl>
        <template #footer>
            <span class="text-label text-muted"
                >Nur die buchende Person kann den Termin ändern.</span
            >
            <UiButton variant="secondary" @click="r = undefined">Schließen</UiButton>
        </template>
    </UiModal>
</template>
