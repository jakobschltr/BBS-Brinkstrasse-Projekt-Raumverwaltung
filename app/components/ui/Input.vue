<script setup lang="ts">
defineProps<{ label: string; hideLabel?: boolean; mono?: boolean; invalid?: boolean }>();
defineOptions({ inheritAttrs: false });
const model = defineModel<string | number>();
// class/style gehören an den Container, alle übrigen Attribute ans <input>
const attrs = useAttrs();
const inputAttrs = computed(() => {
    const { class: _c, style: _s, ...rest } = attrs;
    return rest;
});
</script>

<template>
    <label class="flex flex-col gap-1.5" :class="$attrs.class" :style="$attrs.style">
        <span :class="hideLabel ? 'sr-only' : 'label-caps'">{{ label }}</span>
        <input
            v-model="model"
            v-bind="inputAttrs"
            :aria-invalid="invalid || undefined"
            class="h-control rounded-sm border bg-surface px-3 text-ink"
            :class="[invalid ? 'border-danger' : 'border-line', { 'font-mono': mono }]"
        />
    </label>
</template>
