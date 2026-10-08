<script setup lang="ts">
import type { Raum } from '~/types/raum';

useHead({ title: 'Raumsuche · SensorTec Raumbuchung' });
const { raeume, konflikte, imRaum, oeffneDialog } = useBuchung();
const { heute, vorbei, fruehestens } = useZeit();

interface Suche {
    datum: Datum;
    von: number;
    bis: number;
    personen: number;
    ausstattung: string[];
    gebaeude: 'Alle' | 'A' | 'B';
}
// Standard: nächste volle halbe Stunde am ersten buchbaren Tag, eine Stunde lang
const datumParam = useDatumParam();
const startVorschlag = Math.min(Math.ceil(fruehestens(datumParam.value) / 30) * 30, TAG_ENDE - 60);
const q = reactive<Suche>({
    datum: datumParam.value,
    von: startVorschlag,
    bis: startVorschlag + 60,
    personen: 6,
    ausstattung: [],
    gebaeude: 'Alle',
});
// Platzhalter, später aus dem Suchverlauf des Nutzers
// Zuletzt gesucht: pro Browser gespeichert, wenn aus der Suche heraus reserviert wird
const verlauf = useLocalStorage<Suche[]>('raumsuche-verlauf', []);
const zuletzt = computed(() => verlauf.value.filter((s) => !vorbei(s.datum, s.von)).slice(0, 3));
function merken() {
    const eintrag = { ...q, ausstattung: [...q.ausstattung] };
    const schluessel = JSON.stringify(eintrag);
    verlauf.value = [
        eintrag,
        ...verlauf.value.filter((s) => JSON.stringify(s) !== schluessel),
    ].slice(0, 5);
}

const dauer = computed(() => Math.max(15, q.bis - q.von));
// Gültige Werktage in die URL übernehmen (?date=…), ungültige Eingaben nur im Feld markieren
watch(
    () => q.datum,
    (d) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(d) && !istWochenende(d)) datumParam.value = d;
    },
);
const datumFalsch = computed(() => !/^\d{4}-\d{2}-\d{2}$/.test(q.datum) || istWochenende(q.datum));
const imVorbei = computed(() => !datumFalsch.value && vorbei(q.datum, q.von));
const gueltig = computed(() => q.bis > q.von && !datumFalsch.value && !imVorbei.value);
const passtGrund = (r: Raum) =>
    r.aktiv && r.kapazitaet >= q.personen && (q.gebaeude === 'Alle' || r.gebaeude === q.gebaeude);
const hatAusstattung = (r: Raum) => q.ausstattung.every((e) => r.ausstattung.includes(e));
const istFrei = (r: Raum) => !konflikte(r.id, q.datum, q.von, q.bis).length;

const kandidaten = computed(() => raeume.value.filter((r) => passtGrund(r) && hatAusstattung(r)));
const frei = computed(() =>
    gueltig.value
        ? kandidaten.value.filter(istFrei).toSorted((a, b) => a.kapazitaet - b.kapazitaet)
        : [],
);
const belegt = computed(() => (gueltig.value ? kandidaten.value.filter((r) => !istFrei(r)) : []));

function freiesFenster(r: Raum) {
    const res = imRaum(r.id, q.datum);
    const a = Math.max(TAG_START, ...res.filter((x) => x.ende <= q.von).map((x) => x.ende));
    const b = Math.min(TAG_ENDE, ...res.filter((x) => x.start >= q.bis).map((x) => x.start));
    return `frei ${zeit(a)}–${zeit(b)}`;
}

function naechsteFreieZeit(r: Raum) {
    for (let s = q.von; s + dauer.value <= TAG_ENDE; s += 15)
        if (!konflikte(r.id, q.datum, s, s + dauer.value).length) return s;
    return null;
}

const alternativen = computed(() => {
    if (frei.value.length || !gueltig.value) return [];
    const spaeter = belegt.value
        .map((r) => ({ r, s: naechsteFreieZeit(r) }))
        .filter((x): x is { r: Raum; s: number } => x.s !== null)
        .toSorted((a, b) => a.s - b.s)
        .map(({ r, s }) => ({
            r,
            grund: `${r.code} · ${r.kapazitaet} Personen · erfüllt alle Kriterien, frei ab ${zeit(s)} Uhr`,
            start: s,
            ende: s + dauer.value,
        }));
    const ohne = raeume.value
        .filter((r) => passtGrund(r) && !hatAusstattung(r) && istFrei(r))
        .toSorted((a, b) => a.kapazitaet - b.kapazitaet)
        .slice(0, 2)
        .map((r) => ({
            r,
            grund: `${r.code} · ${r.kapazitaet} Personen · zur gewünschten Zeit frei, aber ohne ${q.ausstattung
                .filter((e) => !r.ausstattung.includes(e))
                .map((e) => AUSSTATTUNG[e])
                .join(', ')}`,
            start: q.von,
            ende: q.bis,
        }));
    return [...spaeter, ...ohne].slice(0, 5);
});

const kriterien = (s: Suche, kurz = false) =>
    [
        kurz
            ? `${tagInfo(s.datum).kurz} ${tagInfo(s.datum).datum} ${zeit(s.von)}–${zeit(s.bis)}`
            : `${tagLang(s.datum)} · ${zeit(s.von)}–${zeit(s.bis)} Uhr`,
        kurz ? `ab ${s.personen} Pers.` : `ab ${s.personen} Personen`,
        s.ausstattung.join(', '),
        s.gebaeude === 'Alle' ? '' : kurz ? `Geb. ${s.gebaeude}` : `Gebäude ${s.gebaeude}`,
    ]
        .filter(Boolean)
        .join(' · ');

const leerText = computed(() => {
    if (datumFalsch.value) return 'Bitte einen Werktag (Mo–Fr) wählen.';
    if (q.bis <= q.von) return 'Das Ende des Zeitraums muss nach dem Beginn liegen.';
    if (imVorbei.value) return `Der Beginn ${zeit(q.von)} Uhr liegt in der Vergangenheit.`;
    const mit = q.ausstattung.length
        ? ` mit ${q.ausstattung.map((e) => AUSSTATTUNG[e]).join(' und ')}`
        : '';
    const wo = q.gebaeude === 'Alle' ? '' : ` in Gebäude ${q.gebaeude}`;
    return `Für ${tagLang(q.datum)}, ${kurzzeit(q.von)} bis ${kurzzeit(q.bis)} Uhr ist kein Raum${mit} für ${q.personen} Personen${wo} frei.`;
});

function setzeVon(v: number) {
    if (q.bis <= v) q.bis = Math.min(TAG_ENDE, v + dauer.value);
    q.von = v;
}

function ausstattungUmschalten(e: string, an: boolean) {
    q.ausstattung = an ? [...q.ausstattung, e] : q.ausstattung.filter((x) => x !== e);
}

function reservieren(r: Raum, start = q.von, ende = q.bis) {
    merken();
    oeffneDialog({
        raumId: r.id,
        datum: q.datum,
        start,
        ende,
        personen: Math.min(q.personen, r.kapazitaet),
    });
}
</script>

<template>
    <section class="flex flex-wrap items-start gap-12">
        <aside
            class="flex min-w-60 shrink grow-0 basis-70 flex-col gap-7"
            aria-label="Suchkriterien"
        >
            <h1 class="font-display text-h1 leading-tight font-semibold">Raumsuche</h1>
            <UiInput
                v-model="q.datum"
                label="Datum"
                type="date"
                :min="heute"
                mono
                :invalid="datumFalsch || imVorbei"
            />
            <fieldset class="flex flex-col gap-2">
                <legend class="label-caps mb-2">Zeitraum</legend>
                <div class="flex items-center gap-2">
                    <UiSelect
                        :model-value="q.von"
                        :options="startOptionen"
                        mono
                        class="flex-1"
                        label="Von"
                        hide-label
                        @update:model-value="setzeVon"
                    />
                    <span class="text-muted">bis</span>
                    <UiSelect
                        v-model="q.bis"
                        :options="endeOptionen"
                        mono
                        class="flex-1"
                        label="Bis"
                        hide-label
                        :invalid="!gueltig"
                    />
                </div>
            </fieldset>
            <UiStepper v-model="q.personen" label="Personen, mindestens" :max="30" />
            <fieldset class="flex flex-col gap-0.5">
                <legend class="label-caps mb-1.5">Ausstattung</legend>
                <UiCheckbox
                    v-for="e in Object.keys(AUSSTATTUNG)"
                    :key="e"
                    :label="e"
                    :model-value="q.ausstattung.includes(e)"
                    @update:model-value="ausstattungUmschalten(e, $event)"
                />
            </fieldset>
            <UiSegmented
                v-model="q.gebaeude"
                label="Standort"
                show-label
                stretch
                :options="[
                    { value: 'Alle', label: 'Alle' },
                    { value: 'A', label: 'Geb. A' },
                    { value: 'B', label: 'Geb. B' },
                ]"
            />
            <!-- Verlauf liegt im localStorage, deshalb erst im Browser rendern -->
            <ClientOnly>
                <div v-if="zuletzt.length" class="flex flex-col gap-1 border-t border-line pt-4">
                    <h2 class="label-caps mb-1">Zuletzt gesucht</h2>
                    <button
                        v-for="s in zuletzt"
                        :key="kriterien(s, true)"
                        type="button"
                        class="min-h-control py-2 text-left text-sm text-primary hover:text-ink"
                        @click="Object.assign(q, { ...s, ausstattung: [...s.ausstattung] })"
                    >
                        {{ kriterien(s, true) }}
                    </button>
                </div>
            </ClientOnly>
        </aside>

        <div class="min-w-0 flex-1 basis-130" aria-live="polite">
            <UiKicker class="pt-3">
                {{
                    gueltig
                        ? `${frei.length} ${frei.length === 1 ? 'Raum' : 'Räume'} frei`
                        : 'Zeitraum prüfen'
                }}
            </UiKicker>
            <p class="mt-1 border-b border-ink pb-4 text-xl">{{ kriterien(q) }}</p>

            <ul v-if="frei.length">
                <li
                    v-for="r in frei"
                    :key="r.id"
                    class="flex flex-wrap items-center gap-x-8 gap-y-4 border-b border-line py-5"
                >
                    <div class="min-w-0 flex-1 basis-65">
                        <NuxtLink
                            :to="{ path: `/raeume/${r.id}`, query: { date: q.datum } }"
                            class="text-name font-semibold text-ink no-underline hover:text-primary"
                            >{{ r.name }}</NuxtLink
                        >
                        <div class="mt-0.5 font-mono text-label text-muted">
                            {{ r.code }} · {{ standort(r) }}
                        </div>
                    </div>
                    <div class="flex flex-1 basis-55 flex-col gap-0.5">
                        <span
                            ><span class="font-mono">{{ r.kapazitaet }}</span> Personen</span
                        >
                        <span class="text-sm text-muted">{{ r.ausstattung.join(', ') }}</span>
                    </div>
                    <div class="flex items-center gap-5">
                        <span class="font-mono text-label text-free">{{ freiesFenster(r) }}</span>
                        <UiButton @click="reservieren(r)">Reservieren</UiButton>
                    </div>
                </li>
            </ul>

            <template v-else>
                <div class="max-w-180 pt-12 pb-8">
                    <p class="text-2xl leading-snug font-medium text-pretty">{{ leerText }}</p>
                    <p v-if="gueltig" class="mt-3 text-muted">
                        {{
                            alternativen.length
                                ? 'Diese Räume kommen dem am nächsten:'
                                : 'Versuchen Sie einen anderen Tag, weniger Personen oder weniger Ausstattung.'
                        }}
                    </p>
                </div>
                <template v-if="alternativen.length">
                    <h2 class="label-caps border-b border-line pb-2">Alternativen</h2>
                    <ul>
                        <li
                            v-for="a in alternativen"
                            :key="a.r.id"
                            class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line py-3.5"
                        >
                            <div>
                                <div class="font-semibold">{{ a.r.name }}</div>
                                <div class="text-sm text-muted">{{ a.grund }}</div>
                            </div>
                            <UiButton variant="outline" @click="reservieren(a.r, a.start, a.ende)">
                                {{ zeit(a.start) }}–{{ zeit(a.ende) }} reservieren
                            </UiButton>
                        </li>
                    </ul>
                </template>
            </template>

            <template v-if="belegt.length && frei.length">
                <h2 class="label-caps border-b border-line pt-10 pb-2">
                    Passend, aber im Zeitraum belegt
                </h2>
                <ul>
                    <li
                        v-for="r in belegt"
                        :key="r.id"
                        class="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-b border-line py-3 text-muted"
                    >
                        <NuxtLink
                            :to="{ path: `/raeume/${r.id}`, query: { date: q.datum } }"
                            class="min-w-60 font-medium text-ink no-underline hover:text-primary"
                            >{{ r.name }}</NuxtLink
                        >
                        <template
                            v-for="c in konflikte(r.id, q.datum, q.von, q.bis).slice(0, 1)"
                            :key="c.id"
                        >
                            <span class="font-mono text-label text-busy">
                                belegt {{ zeit(c.start) }}–{{ zeit(c.ende) }}
                            </span>
                            <span class="text-sm">{{ c.titel }} · {{ c.von }}</span>
                        </template>
                    </li>
                </ul>
            </template>
        </div>
    </section>
</template>
