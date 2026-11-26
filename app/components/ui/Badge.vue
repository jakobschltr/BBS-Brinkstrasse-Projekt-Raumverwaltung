<script setup lang="ts">
const { tone = 'muted' } = defineProps<{ tone?: 'free' | 'busy' | 'danger' | 'muted' }>();
const farbe = {
    free: 'text-free',
    busy: 'text-busy',
    danger: 'text-danger',
    muted: 'text-muted',
} as const;
</script>

<template>
    <span class="text-sm font-medium" :class="farbe[tone]"><slot /></span>
</template>
