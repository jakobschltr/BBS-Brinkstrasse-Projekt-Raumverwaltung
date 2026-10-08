<script setup lang="ts">
const { istFacility, name } = useRolle();
const supabase = useSupabaseClient();

const links = computed(() => [
    { to: '/', label: 'Belegung' },
    { to: '/raeume', label: 'Raumsuche' },
    { to: '/reservierungen', label: 'Meine Reservierungen' },
    ...(istFacility.value ? [{ to: '/verwaltung', label: 'Verwaltung' }] : []),
]);

async function abmelden() {
    await supabase.auth.signOut();
    await navigateTo('/login');
}
</script>

<template>
    <header
        class="sticky top-0 z-20 flex flex-wrap items-stretch gap-x-6 gap-y-2 border-b border-line bg-bg px-8"
    >
        <AppLogo class="py-4.5" />
        <nav aria-label="Hauptnavigation" class="flex flex-1 flex-wrap gap-2">
            <NuxtLink
                v-for="l in links"
                :key="l.to"
                :to="l.to"
                class="flex min-h-control items-center border-b-2 border-transparent px-2 font-display text-base font-semibold tracking-caps whitespace-nowrap text-muted uppercase no-underline hover:text-ink"
                exact-active-class="!border-primary !text-ink"
                :class="{
                    '!border-primary !text-ink': l.to !== '/' && $route.path.startsWith(l.to),
                }"
            >
                {{ l.label }}
            </NuxtLink>
        </nav>
        <div class="flex items-center gap-4 text-sm">
            <span>
                <span class="font-semibold">{{ name }}</span>
                <span v-if="istFacility" class="text-muted"> · Facility Management</span>
            </span>
            <button
                type="button"
                class="min-h-control text-primary hover:text-ink"
                @click="abmelden"
            >
                Abmelden
            </button>
        </div>
    </header>
</template>
