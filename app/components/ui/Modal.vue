<script setup lang="ts">
defineProps<{ kicker?: string; title: string }>();
const emit = defineEmits<{ close: [] }>();
const dialog = useTemplateRef('dialog');
onMounted(() => dialog.value?.showModal());
</script>

<template>
    <dialog
        ref="dialog"
        aria-labelledby="modal-title"
        class="m-auto mt-16 w-full max-w-150 rounded-sm bg-surface p-0 text-ink shadow-modal backdrop:bg-scrim"
        @cancel.prevent="emit('close')"
        @click.self="emit('close')"
    >
        <!-- Klicks auf den Hintergrund treffen das <dialog> selbst, Klicks in den Inhalt dieses div -->
        <div class="p-8">
            <div class="flex items-start justify-between gap-4">
                <div>
                    <UiKicker v-if="kicker">{{ kicker }}</UiKicker>
                    <h2
                        id="modal-title"
                        class="mt-1 font-display text-h2 leading-tight font-semibold"
                    >
                        {{ title }}
                    </h2>
                    <slot name="meta" />
                </div>
                <button
                    type="button"
                    aria-label="Schließen"
                    class="grid size-control place-items-center text-muted hover:text-ink"
                    @click="emit('close')"
                >
                    <Icon name="lucide:x" class="size-6" />
                </button>
            </div>
            <slot />
            <div class="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5">
                <slot name="footer" />
            </div>
        </div>
    </dialog>
</template>
