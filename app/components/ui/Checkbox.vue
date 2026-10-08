<script setup lang="ts">
defineProps<{ label: string }>();
const model = defineModel<boolean>({ required: true });
</script>

<template>
    <label class="flex min-h-control cursor-pointer items-center gap-3">
        <input v-model="model" type="checkbox" class="peer sr-only" />
        <span
            class="grid size-5 place-items-center rounded-sm border-2 text-surface peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
            :class="model ? 'border-primary bg-primary' : 'border-muted bg-surface'"
        >
            <Icon v-if="model" name="lucide:check" class="size-3.5" />
        </span>
        <span>{{ label }}</span>
    </label>
</template>
