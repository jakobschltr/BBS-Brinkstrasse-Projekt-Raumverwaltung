<script setup lang="ts">
const { min = 1, max = 99 } = defineProps<{ label: string; min?: number; max?: number }>();
const model = defineModel<number>({ required: true });
const id = useId();
</script>

<template>
    <div class="flex flex-col gap-2">
        <span :id class="label-caps">{{ label }}</span>
        <div class="flex items-center" role="group" :aria-labelledby="id">
            <button
                type="button"
                aria-label="Weniger"
                class="grid size-control place-items-center border border-line bg-surface"
                :disabled="model <= min"
                @click="model--"
            >
                <Icon name="lucide:minus" />
            </button>
            <output class="w-16 text-center font-mono text-stat" aria-live="polite">{{
                model
            }}</output>
            <button
                type="button"
                aria-label="Mehr"
                class="grid size-control place-items-center border border-line bg-surface"
                :disabled="model >= max"
                @click="model++"
            >
                <Icon name="lucide:plus" />
            </button>
        </div>
    </div>
</template>
