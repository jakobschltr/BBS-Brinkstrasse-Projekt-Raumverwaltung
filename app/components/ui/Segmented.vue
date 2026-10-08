<script setup lang="ts" generic="T extends string | number | boolean">
defineProps<{
    label: string;
    options: { value: T; label: string; sub?: string }[];
    showLabel?: boolean;
    stretch?: boolean;
}>();
const model = defineModel<T>({ required: true });
</script>

<template>
    <fieldset class="flex flex-col gap-2">
        <legend :class="showLabel ? 'label-caps mb-2' : 'sr-only'">{{ label }}</legend>
        <div class="flex">
            <button
                v-for="o in options"
                :key="String(o.value)"
                type="button"
                :aria-pressed="model === o.value"
                class="-ml-px flex min-h-control min-w-16 flex-col items-center justify-center border px-3.5 leading-tight font-medium first:ml-0"
                :class="[
                    model === o.value
                        ? 'relative border-ink bg-ink text-surface'
                        : 'border-line bg-surface text-ink',
                    { 'flex-1': stretch },
                ]"
                @click="model = o.value"
            >
                <span :class="o.sub ? 'text-sm font-semibold' : 'text-sm'">{{ o.label }}</span>
                <span v-if="o.sub" class="font-mono text-2xs">{{ o.sub }}</span>
            </button>
        </div>
    </fieldset>
</template>
