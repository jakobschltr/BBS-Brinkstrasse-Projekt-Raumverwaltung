<template>
    <div
        role="alert"
        class="flex items-start gap-2.5 rounded-sm bg-danger-bg px-4 py-3 text-danger"
    >
        <Icon name="lucide:circle-alert" class="mt-0.5 size-4.5 flex-none" />
        <div class="min-w-0 flex-1"><slot /></div>
    </div>
</template>
