<script setup lang="ts" generic="T extends string | number">
defineProps<{
    label: string;
    hideLabel?: boolean;
    options: { value: T; label: string }[];
    mono?: boolean;
    invalid?: boolean;
}>();
const model = defineModel<T>({ required: true });
</script>

<template>
    <label class="flex flex-col gap-1.5">
        <span :class="hideLabel ? 'sr-only' : 'label-caps'">{{ label }}</span>
        <select
            v-model="model"
            class="h-control rounded-sm border bg-surface px-2.5 text-ink"
            :class="[invalid ? 'border-danger' : 'border-line', { 'font-mono text-sm': mono }]"
        >
            <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
    </label>
</template>
