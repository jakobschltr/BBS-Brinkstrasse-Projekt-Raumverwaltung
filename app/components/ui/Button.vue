<script setup lang="ts">
const { variant = 'primary', type = 'button' } = defineProps<{
    variant?: 'primary' | 'outline' | 'secondary' | 'ghost' | 'link' | 'danger' | 'danger-link';
    type?: 'button' | 'submit';
    to?: string;
}>();

// Im Template ist resolveComponent nicht verfügbar, deshalb hier auflösen
const NuxtLink = resolveComponent('NuxtLink');

const klassen = {
    primary:
        'bg-primary text-surface font-semibold px-5 hover:bg-primary-hover disabled:bg-primary-soft disabled:opacity-100',
    outline:
        'border border-primary bg-surface text-primary font-semibold px-4 hover:bg-primary hover:text-surface',
    secondary: 'border border-line bg-surface text-ink font-medium px-4 hover:border-ink',
    ghost: 'text-ink px-4',
    link: 'text-primary font-medium px-2.5 hover:underline',
    danger: 'bg-danger text-surface font-semibold px-3.5',
    'danger-link': 'text-danger font-medium px-2.5 hover:underline',
} as const;
</script>

<template>
    <component
        :is="to ? NuxtLink : 'button'"
        :to
        :type="to ? undefined : type"
        class="inline-flex min-h-control items-center justify-center gap-2 rounded-sm whitespace-nowrap no-underline disabled:cursor-not-allowed disabled:opacity-60"
        :class="klassen[variant]"
    >
        <slot />
    </component>
</template>
