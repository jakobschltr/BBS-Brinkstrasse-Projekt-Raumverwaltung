<script setup lang="ts">
const { istFacility, name, profil } = useRolle();
const supabase = useSupabaseClient();

const links = computed(() => [
    { to: '/', label: 'Belegung' },
    { to: '/raeume', label: 'Raumsuche' },
    { to: '/reservierungen', label: 'Meine Reservierungen' },
    ...(istFacility.value ? [{ to: '/verwaltung', label: 'Verwaltung' }] : []),
]);

async function abmelden() {
    await supabase.auth.signOut();
    profil.value = null;
    await navigateTo('/login');
}
</script>

<template>
    <header
        class="sticky top-0 z-20 flex items-stretch gap-x-4 border-b border-line bg-bg px-6 lg:gap-x-6 lg:px-8"
    >
        <AppLogo class="py-4.5" />
        <nav aria-label="Hauptnavigation" class="flex min-w-0 flex-1 gap-1 lg:gap-2">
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
            <!-- Auf Tablet-Breite nur Abmelden, damit die Navigation einzeilig bleibt -->
            <span class="hidden lg:inline">
                <span class="font-semibold">{{ name }}</span>
                <span v-if="istFacility" class="hidden text-muted xl:inline">
                    · Facility Management</span
                >
            </span>
            <button
                type="button"
                class="min-h-control whitespace-nowrap text-primary hover:text-ink"
                :title="name"
                @click="abmelden"
            >
                Abmelden
            </button>
        </div>
    </header>
</template>
