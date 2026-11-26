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
        <span :class="{ 'sr-only': hideLabel, 'label-caps': !hideLabel }">{{ label }}</span>
        <select
            v-model="model"
            class="h-control rounded-sm border bg-surface px-2.5 text-ink"
            :class="{
                'border-danger': invalid,
                'border-line': !invalid,
                'font-mono text-sm': mono,
            }"
        >
            <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
    </label>
</template>
