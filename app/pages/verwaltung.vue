<script setup lang="ts">
import type { Raum } from '~/types/raum';

definePageMeta({ middleware: 'facility' });
useHead({ title: 'Verwaltung · SensorTec Raumbuchung' });
const { raeume, reservierungen, raum, bearbeite, storniere, meldung } = useBuchung();
const { tage, vorbei } = useZeit();

const tab = ref<'raeume' | 'res'>('raeume');
const entwurf = ref<Raum | null>(null);
const sortiert = computed(() => raeume.value.toSorted((a, b) => a.code.localeCompare(b.code)));

function neuerRaum() {
    tab.value = 'raeume';
    entwurf.value = {
        id: 0,
        name: '',
        code: '',
        gebaeude: 'A',
        etage: 'EG',
        kapazitaet: 6,
        ausstattung: [],
        aktiv: true,
        hinweis: '',
    };
}

function raumSpeichern() {
    const e = entwurf.value;
    if (!e) return;
    const raumDaten = { ...e, name: e.name.trim(), code: e.code.trim(), hinweis: e.hinweis.trim() };
    if (!raumDaten.name || !raumDaten.code) {
        meldung('Name und Raumnummer sind Pflichtfelder.');
        return;
    }
    if (!Number.isInteger(raumDaten.kapazitaet) || raumDaten.kapazitaet < 1) {
        meldung('Die Kapazität muss eine ganze Zahl ab 1 sein.');
        return;
    }
    const doppelt = raeume.value.some(
        (r) => r.id !== e.id && r.code.toLowerCase() === raumDaten.code.toLowerCase(),
    );
    if (doppelt) {
        meldung(`Die Raumnummer ${raumDaten.code} ist bereits vergeben.`);
        return;
    }
    if (e.id) raeume.value = raeume.value.map((r) => (r.id === e.id ? raumDaten : r));
    else raeume.value.push({ ...raumDaten, id: Math.max(0, ...raeume.value.map((r) => r.id)) + 1 });
    meldung(`Gespeichert: ${raumDaten.name}`);
    entwurf.value = null;
}

function sperreUmschalten(r: Raum) {
    r.hinweis = r.aktiv ? r.hinweis || 'Durch Facility Management gesperrt' : '';
    r.aktiv = !r.aktiv;
}

// Reservierungen
const tag = ref(-1);
const suche = ref('');
const gefiltert = computed(() => {
    const t = suche.value.trim().toLowerCase();
    return reservierungen.value
        .filter((r) => tag.value < 0 || r.tag === tag.value)
        .filter((r) => {
            const rm = raum(r.raumId);
            return !t || `${rm?.name} ${rm?.code} ${r.von} ${r.titel}`.toLowerCase().includes(t);
        })
        .toSorted(
            (a, b) =>
                a.tag - b.tag ||
                a.start - b.start ||
                (raum(a.raumId)?.code ?? '').localeCompare(raum(b.raumId)?.code ?? ''),
        );
});
const leerText = computed(() =>
    suche.value
        ? `Keine Reservierung passt zu „${suche.value}“${tag.value >= 0 ? ` am ${tage.value[tag.value]?.lang}` : ''}.`
        : `Für ${tag.value >= 0 ? tage.value[tag.value]?.lang : 'diese Woche'} gibt es keine Reservierungen.`,
);
</script>

<template>
    <section>
        <UiKicker>Facility Management</UiKicker>
        <h1 class="mt-1 font-display text-h1 leading-tight font-semibold">Verwaltung</h1>
        <div class="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink">
            <div role="tablist" class="flex gap-2">
                <button
                    v-for="t in [
                        { k: 'raeume', l: 'Räume', n: raeume.length },
                        { k: 'res', l: 'Alle Reservierungen', n: reservierungen.length },
                    ] as const"
                    :key="t.k"
                    role="tab"
                    type="button"
                    :aria-selected="tab === t.k"
                    class="mr-4 min-h-control border-b-3 px-1 font-display text-lg font-semibold tracking-caps uppercase"
                    :class="
                        tab === t.k ? 'border-primary text-ink' : 'border-transparent text-muted'
                    "
                    @click="tab = t.k"
                >
                    {{ t.l }}
                    <span class="font-mono text-label font-normal tracking-normal">{{ t.n }}</span>
                </button>
            </div>
            <UiButton v-if="tab === 'raeume'" variant="outline" class="mb-2" @click="neuerRaum">
                Raum anlegen
            </UiButton>
        </div>

        <div v-if="tab === 'raeume'" role="tabpanel">
            <RaumFormular
                v-if="entwurf"
                v-model="entwurf"
                @speichern="raumSpeichern"
                @abbrechen="entwurf = null"
            />
            <div class="mt-4 overflow-x-auto">
                <table class="w-full min-w-250 text-left">
                    <thead class="label-caps border-b border-line">
                        <tr class="grid-raeume grid gap-4 py-2">
                            <th>Nr.</th>
                            <th>Raum</th>
                            <th>Standort</th>
                            <th>Pers.</th>
                            <th>Ausstattung</th>
                            <th>Status</th>
                            <th><span class="sr-only">Aktionen</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="r in sortiert"
                            :key="r.id"
                            class="grid-raeume grid min-h-13 items-center gap-4 border-b border-line"
                        >
                            <td class="font-mono text-label">{{ r.code }}</td>
                            <td class="font-medium">{{ r.name }}</td>
                            <td class="text-sm text-muted">{{ standort(r) }}</td>
                            <td class="font-mono">{{ r.kapazitaet }}</td>
                            <td class="text-sm text-muted">{{ r.ausstattung.join(', ') }}</td>
                            <td>
                                <UiBadge :tone="r.aktiv ? 'free' : 'danger'">
                                    {{
                                        r.aktiv
                                            ? 'Buchbar'
                                            : `Gesperrt${r.hinweis ? ` · ${r.hinweis}` : ''}`
                                    }}
                                </UiBadge>
                            </td>
                            <td class="flex justify-end gap-1">
                                <UiButton
                                    variant="link"
                                    @click="entwurf = { ...r, ausstattung: [...r.ausstattung] }"
                                >
                                    Bearbeiten
                                </UiButton>
                                <UiButton
                                    variant="link"
                                    class="font-normal text-ink"
                                    @click="sperreUmschalten(r)"
                                >
                                    {{ r.aktiv ? 'Sperren' : 'Freigeben' }}
                                </UiButton>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div v-else role="tabpanel">
            <div class="mt-6 flex flex-wrap items-center gap-4">
                <UiSegmented
                    v-model="tag"
                    label="Tag"
                    :options="[
                        { value: -1, label: 'Alle' },
                        ...tage.map((d, i) => ({ value: i, label: `${d.kurz} ${d.datum}` })),
                    ]"
                />
                <label class="shrink grow-0 basis-80">
                    <span class="sr-only">Reservierungen durchsuchen</span>
                    <input
                        v-model="suche"
                        type="search"
                        placeholder="Raum, Person oder Titel"
                        class="h-control w-full rounded-sm border border-line bg-surface px-3"
                    />
                </label>
                <span class="font-mono text-label text-muted" aria-live="polite">
                    {{ gefiltert.length }} Einträge
                </span>
            </div>
            <div class="mt-4 overflow-x-auto">
                <table class="w-full min-w-250 text-left">
                    <thead class="label-caps border-b border-line">
                        <tr class="grid-reservierungen grid gap-4 py-2">
                            <th>Tag</th>
                            <th>Zeit</th>
                            <th>Raum</th>
                            <th>Titel</th>
                            <th>Gebucht von</th>
                            <th><span class="sr-only">Aktionen</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="r in gefiltert"
                            :key="r.id"
                            class="grid-reservierungen grid min-h-13 items-center gap-4 border-b border-line"
                            :class="vorbei(r.tag, r.ende) ? 'text-muted' : 'text-ink'"
                        >
                            <td class="font-mono text-label">
                                {{ tage[r.tag]?.kurz }} {{ tage[r.tag]?.datum }}
                            </td>
                            <td class="font-mono text-label">
                                {{ zeit(r.start) }}–{{ zeit(r.ende) }}
                            </td>
                            <td>
                                <span class="font-medium">{{ raum(r.raumId)?.name }}</span>
                                <span class="font-mono text-xs text-muted">{{
                                    raum(r.raumId)?.code
                                }}</span>
                            </td>
                            <td>{{ r.titel }}</td>
                            <td class="text-sm">{{ r.von }}</td>
                            <td class="flex justify-end gap-1">
                                <template v-if="!vorbei(r.tag, r.ende)">
                                    <UiButton variant="link" @click="bearbeite(r)"
                                        >Bearbeiten</UiButton
                                    >
                                    <UiButton
                                        variant="danger-link"
                                        class="font-normal"
                                        @click="storniere(r.id)"
                                    >
                                        Stornieren
                                    </UiButton>
                                </template>
                            </td>
                        </tr>
                    </tbody>
                </table>
                <p v-if="!gefiltert.length" class="py-8 text-xl">{{ leerText }}</p>
            </div>
        </div>
    </section>
</template>
