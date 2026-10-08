<script setup lang="ts">
defineProps<{ label: string; mono?: boolean; invalid?: boolean }>();
defineOptions({ inheritAttrs: false });
const model = defineModel<string | number>();
</script>

<template>
    <label class="flex flex-col gap-1.5">
        <span class="label-caps">{{ label }}</span>
        <input
            v-model="model"
            v-bind="$attrs"
            :aria-invalid="invalid || undefined"
            class="h-control rounded-sm border bg-surface px-3 text-ink"
            :class="[invalid ? 'border-danger' : 'border-line', { 'font-mono': mono }]"
        />
    </label>
</template>
