<script setup lang="ts">
import type { Toast } from '~/composables/useBuchung';

const toast = useState<Toast | undefined>('toast', () => undefined);
watchDebounced(toast, () => (toast.value = undefined), { debounce: 6000 });
</script>

<template>
    <div aria-live="polite" class="fixed bottom-6 left-6 z-60">
        <div
            v-if="toast"
            class="flex min-h-13 items-center gap-4 rounded-sm bg-ink py-1 pr-1 pl-4 text-surface"
        >
            <span class="text-sm">{{ toast.text }}</span>
            <button
                v-if="toast.undo"
                type="button"
                class="min-h-control px-3 font-semibold text-surface underline"
                @click="(toast.undo(), (toast = undefined))"
            >
                Rückgängig
            </button>
        </div>
    </div>
</template>
