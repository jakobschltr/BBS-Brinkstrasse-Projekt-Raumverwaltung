<script setup lang="ts">
const { large } = defineProps<{ large?: boolean }>();
</script>

<template>
    <div class="flex items-baseline gap-2.5">
        <span
            class="font-display font-semibold tracking-logo"
            :class="large ? 'text-stat' : 'text-title'"
            >SENSORTEC</span
        >
        <span class="font-mono text-xs text-muted" :class="{ 'hidden lg:inline': !large }"
            >Raumbuchung</span
        >
    </div>
</template>
