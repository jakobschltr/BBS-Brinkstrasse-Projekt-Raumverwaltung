<script setup lang="ts">
defineProps<{ label: string }>();
defineOptions({ inheritAttrs: false });
const model = defineModel<string>();
// class/style gehören an den Container, alle übrigen Attribute ans <textarea>
const attrs = useAttrs();
const feldAttrs = computed(() => {
    const { class: _c, style: _s, ...rest } = attrs;
    return rest;
});
</script>

<template>
    <label class="flex flex-col gap-1.5" :class="$attrs.class" :style="$attrs.style">
        <span class="label-caps">{{ label }}</span>
        <textarea
            v-model="model"
            v-bind="feldAttrs"
            class="min-h-22 rounded-sm border border-line bg-surface px-3 py-2.5 text-ink"
        />
    </label>
</template>
