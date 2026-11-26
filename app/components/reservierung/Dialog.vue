<script setup lang="ts">
const { dialog: d, raeume, raum, konflikte, speichern, speichert } = useBuchung();
const { name } = useRolle();
const { heute, vorbei, fruehestens } = useZeit();

const versucht = ref(false);
const serverFehler = ref<string>();
// Neuer Entwurf → Validierungs- und Serverzustand zurücksetzen
watch(
    () => d.value?.id ?? d.value,
    () => {
        versucht.value = false;
        serverFehler.value = undefined;
    },
);
// Nach Eingaben ist eine alte Servermeldung (z. B. "inzwischen belegt") nicht mehr aktuell
watch(d, () => (serverFehler.value = undefined), { deep: true });

const rm = computed(() => d.value && raum(d.value.raumId));
const dauer = computed(() => (d.value ? Math.max(15, d.value.ende - d.value.start) : 60));
const ohneDatum = computed(() => !!d.value && !istDatum(d.value.datum));
const wochenende = computed(() => !!d.value && !ohneDatum.value && istWochenende(d.value.datum));
const zeitFalsch = computed(() => !!d.value && d.value.ende <= d.value.start);
const vergangen = computed(
    () => !!d.value && !ohneDatum.value && vorbei(d.value.datum, d.value.start),
);
const konflikt = computed(() =>
    !d.value || zeitFalsch.value || ohneDatum.value
        ? []
        : konflikte(d.value.raumId, d.value.datum, d.value.start, d.value.ende, d.value.id),
);
const personenFalsch = computed(
    () => !!d.value && (!Number.isInteger(d.value.personen) || d.value.personen < 1),
);
const zuViele = computed(() => !!d.value && !!rm.value && d.value.personen > rm.value.kapazitaet);
const ohneTitel = computed(() => versucht.value && !d.value?.titel.trim());

const fehler = computed(() => {
    if (!d.value || !rm.value) return [];
    const { name: raumName, aktiv, hinweis, kapazitaet } = rm.value;
    const datumFehler =
        (ohneDatum.value && 'Bitte ein Datum wählen.') ||
        (wochenende.value && 'Am Wochenende kann nicht gebucht werden.');
    const zeitFehler =
        (zeitFalsch.value && 'Das Ende muss nach dem Beginn liegen.') ||
        (vergangen.value && `Der Beginn ${zeit(d.value.start)} Uhr liegt in der Vergangenheit.`);
    const personenFehler =
        (personenFalsch.value && 'Bitte die Anzahl der Teilnehmenden angeben.') ||
        (zuViele.value && `${raumName} ist für höchstens ${kapazitaet} Personen ausgelegt.`);
    return [
        datumFehler,
        zeitFehler,
        !aktiv && `${raumName} ist gesperrt${hinweis ? ` (${hinweis})` : ''}.`,
        personenFehler,
        ohneTitel.value && 'Bitte einen Titel für den Termin angeben.',
        serverFehler.value,
    ].filter((f): f is string => !!f);
});

// Freie Zeitfenster gleicher Dauer: Anfang und Ende jeder Lücke, nächstgelegene zuerst
const slots = computed(() => {
    const e = d.value;
    if (!e || !konflikt.value.length) return [];
    const frei = startzeiten(fruehestens(e.datum), dauer.value).filter(
        (s) => !konflikte(e.raumId, e.datum, s, s + dauer.value, e.id).length,
    );
    const raender = frei.filter((s, i) => frei[i - 1] !== s - 15 || frei[i + 1] !== s + 15);
    return [...new Set(raender)]
        .toSorted((a, b) => Math.abs(a - e.start) - Math.abs(b - e.start))
        .slice(0, 4)
        .toSorted((a, b) => a - b);
});

const alternativen = computed(() => {
    const e = d.value;
    if (!e || !konflikt.value.length) return [];
    return raeume.value
        .filter(
            (r) =>
                r.id !== e.raumId &&
                r.aktiv &&
                r.kapazitaet >= e.personen &&
                !konflikte(r.id, e.datum, e.start, e.ende, e.id).length,
        )
        .toSorted((a, b) => a.kapazitaet - b.kapazitaet)
        .slice(0, 3);
});

const ok = computed(
    () =>
        !ohneDatum.value &&
        !wochenende.value &&
        !konflikt.value.length &&
        !zeitFalsch.value &&
        !vergangen.value &&
        !personenFalsch.value &&
        !zuViele.value &&
        !!rm.value?.aktiv,
);

const raumOptionen = computed(() =>
    raeume.value
        .toSorted((a, b) => a.code.localeCompare(b.code))
        .map((r) => ({ value: r.id, label: `${r.name} · ${r.code} · ${r.kapazitaet} P.` })),
);

const absenden = async () => {
    if (!d.value || !ok.value || speichert.value) return;
    if (!d.value.titel.trim()) {
        versucht.value = true;
        return;
    }
    serverFehler.value = await speichern({
        ...d.value,
        titel: d.value.titel.trim(),
        beschreibung: d.value.beschreibung.trim(),
    });
};
</script>

<template>
    <UiModal
        v-if="d && rm"
        :kicker="d.id ? 'Reservierung ändern' : 'Neue Reservierung'"
        :title="rm.name"
        @close="d = undefined"
    >
        <template #meta>
            <div class="mt-1 font-mono text-label text-muted">
                {{ rm.code }} · {{ standort(rm) }} · bis {{ rm.kapazitaet }} Personen ·
                {{ rm.ausstattung.join(', ') }}
            </div>
        </template>

        <form id="reservierung" class="mt-6 grid grid-cols-2 gap-4" @submit.prevent="absenden">
            <UiSelect v-model="d.raumId" label="Raum" :options="raumOptionen" class="col-span-2" />
            <UiInput
                v-model="d.datum"
                label="Datum"
                type="date"
                :min="heute"
                required
                mono
                :invalid="ohneDatum || wochenende || vergangen"
            />
            <UiInput
                v-model.number="d.personen"
                label="Teilnehmende"
                type="number"
                min="1"
                mono
                :invalid="personenFalsch || zuViele"
            />
            <UiZeitraum
                v-model:von="d.start"
                v-model:bis="d.ende"
                :invalid="!!konflikt.length || zeitFalsch || vergangen"
                class="col-span-2"
            />
            <UiInput
                v-model="d.titel"
                label="Titel des Termins"
                placeholder="z. B. Abstimmung Wartungsvertrag Druckluft"
                class="col-span-2"
                :invalid="ohneTitel"
            />
            <UiTextarea
                v-model="d.beschreibung"
                label="Beschreibung (optional)"
                placeholder="Agenda, Ansprechpartner, benötigte Technik …"
                maxlength="2000"
                rows="3"
                class="col-span-2"
            />
        </form>

        <div
            v-if="konflikt.length"
            role="alert"
            class="mt-5 flex gap-3 rounded-sm bg-danger-bg p-4"
        >
            <Icon name="lucide:circle-alert" class="mt-0.5 size-5 flex-none text-danger" />
            <div class="min-w-0 flex-1">
                <div class="font-semibold text-danger">
                    Der Raum ist im gewählten Zeitraum bereits belegt.
                </div>
                <div v-for="c in konflikt" :key="c.id" class="mt-1.5 text-sm">
                    <span class="font-mono">{{ zeit(c.start) }}–{{ zeit(c.ende) }}</span> ·
                    {{ c.titel }} · {{ c.von }}
                </div>
                <template v-if="slots.length">
                    <UiKicker class="mt-4">
                        Freie Zeiten ({{ dauer }} Min.) am {{ tagInfo(d.datum).lang }}
                    </UiKicker>
                    <div class="mt-1.5 flex flex-wrap gap-2">
                        <button
                            v-for="s in slots"
                            :key="s"
                            type="button"
                            class="min-h-control rounded-sm border border-ink bg-surface px-3 font-mono text-label hover:bg-ink hover:text-surface"
                            @click="((d.start = s), (d.ende = s + dauer))"
                        >
                            {{ zeit(s) }}–{{ zeit(s + dauer) }}
                        </button>
                    </div>
                </template>
                <template v-if="alternativen.length">
                    <UiKicker class="mt-4">Zur selben Zeit frei</UiKicker>
                    <div class="mt-1.5 flex flex-wrap gap-2">
                        <button
                            v-for="r in alternativen"
                            :key="r.id"
                            type="button"
                            class="min-h-control rounded-sm border border-ink bg-surface px-3 text-sm hover:bg-ink hover:text-surface"
                            @click="d.raumId = r.id"
                        >
                            {{ r.name }} · {{ r.kapazitaet }} P.
                        </button>
                    </div>
                </template>
            </div>
        </div>

        <UiAlert v-for="f in fehler" :key="f" class="mt-3">{{ f }}</UiAlert>

        <div v-if="ok && !serverFehler" class="mt-5 flex items-center gap-2 text-sm text-free">
            <span class="size-2 rounded-full bg-free" />
            Raum ist am {{ tagLang(d.datum) }} von {{ zeit(d.start) }} bis {{ zeit(d.ende) }} Uhr
            frei.
        </div>

        <template #footer>
            <span class="text-label text-muted">Gebucht für {{ d.von ?? name }}</span>
            <div class="flex gap-2">
                <UiButton variant="ghost" @click="d = undefined">Abbrechen</UiButton>
                <UiButton
                    type="submit"
                    form="reservierung"
                    class="px-6"
                    :disabled="!ok || speichert"
                >
                    {{
                        speichert
                            ? 'Wird gespeichert …'
                            : d.id
                              ? 'Änderung speichern'
                              : 'Reservieren'
                    }}
                </UiButton>
            </div>
        </template>
    </UiModal>
</template>
