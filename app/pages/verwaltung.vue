<script setup lang="ts">
import type { Raum } from '~/types/raum';

definePageMeta({ middleware: 'facility' });
useHead({ title: 'Verwaltung · SensorTec Raumbuchung' });
const { raeume, reservierungen, raum, bearbeite, storniere, meldung, raumSpeichern } = useBuchung();
const { vorbei } = useZeit();

const tab = ref<'raeume' | 'res'>('raeume');
const entwurf = ref<Raum>();
const speichert = ref(false);
const sortiert = computed(() => raeume.value.toSorted((a, b) => a.code.localeCompare(b.code)));

const neuerRaum = () => {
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
};

const entwurfSpeichern = async () => {
    const e = entwurf.value;
    if (!e || speichert.value) return;
    const raumDaten = { ...e, name: e.name.trim(), code: e.code.trim(), hinweis: e.hinweis.trim() };
    if (!raumDaten.name || !raumDaten.code)
        return meldung('Name und Raumnummer sind Pflichtfelder.');
    if (!Number.isInteger(raumDaten.kapazitaet) || raumDaten.kapazitaet < 1)
        return meldung('Die Kapazität muss eine ganze Zahl ab 1 sein.');
    const doppelt = raeume.value.some(
        (r) => r.id !== e.id && r.code.toLowerCase() === raumDaten.code.toLowerCase(),
    );
    if (doppelt) return meldung(`Die Raumnummer ${raumDaten.code} ist bereits vergeben.`);
    speichert.value = true;
    const fehler = await raumSpeichern(raumDaten);
    speichert.value = false;
    if (fehler) return meldung(fehler);
    meldung(`Gespeichert: ${raumDaten.name}`);
    entwurf.value = undefined;
};

const sperreUmschalten = async (r: Raum) => {
    const fehler = await raumSpeichern({
        ...r,
        aktiv: !r.aktiv,
        hinweis: r.aktiv ? r.hinweis || 'Durch Facility Management gesperrt' : '',
    });
    meldung(fehler ?? `${r.name} ${r.aktiv ? 'gesperrt' : 'freigegeben'}.`);
};

// Reservierungen: standardmäßig anstehende, optional ein bestimmter Tag
const zeitraum = ref<'anstehend' | 'alle'>('anstehend');
const datum = ref('');
const suche = ref('');
const gefiltert = computed(() => {
    const t = suche.value.trim().toLowerCase();
    return reservierungen.value
        .filter((r) =>
            datum.value
                ? r.datum === datum.value
                : zeitraum.value === 'alle' || !vorbei(r.datum, r.ende),
        )
        .filter((r) => {
            const rm = raum(r.raumId);
            return !t || `${rm?.name} ${rm?.code} ${r.von} ${r.titel}`.toLowerCase().includes(t);
        })
        .toSorted(
            (a, b) =>
                a.datum.localeCompare(b.datum) ||
                a.start - b.start ||
                (raum(a.raumId)?.code ?? '').localeCompare(raum(b.raumId)?.code ?? ''),
        );
});
const leerText = computed(() => {
    const wann = datum.value ? ` am ${tagLang(datum.value)}` : '';
    if (suche.value) return `Keine Reservierung passt zu „${suche.value}“${wann}.`;
    if (datum.value) return `Am ${tagLang(datum.value)} gibt es keine Reservierungen.`;
    return zeitraum.value === 'anstehend'
        ? 'Es gibt keine anstehenden Reservierungen.'
        : 'Es gibt keine Reservierungen.';
});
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
                    :class="{
                        'border-primary text-ink': tab === t.k,
                        'border-transparent text-muted': tab !== t.k,
                    }"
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
                @speichern="entwurfSpeichern"
                @abbrechen="entwurf = undefined"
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
                    v-model="zeitraum"
                    label="Zeitraum"
                    :options="[
                        { value: 'anstehend', label: 'Anstehend' },
                        { value: 'alle', label: 'Alle' },
                    ]"
                    :class="{ 'opacity-50': datum }"
                />
                <UiInput v-model="datum" label="Tag filtern" hide-label type="date" mono />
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
                            :class="{
                                'text-muted': vorbei(r.datum, r.ende),
                                'text-ink': !vorbei(r.datum, r.ende),
                            }"
                        >
                            <td class="font-mono text-label">
                                {{ tagInfo(r.datum).kurz }} {{ tagInfo(r.datum).datum }}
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
                                <template v-if="!vorbei(r.datum, r.ende)">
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
