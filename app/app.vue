<script setup lang="ts">
// Uhrzeit für "jetzt"-Linie, Status und Vergangenheitsprüfung aktuell halten
const { aktualisieren } = useZeit();
useIntervalFn(aktualisieren, 60_000);
</script>

<template>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
        <NuxtPage />
    </NuxtLayout>
    <UiToast />
</template>
