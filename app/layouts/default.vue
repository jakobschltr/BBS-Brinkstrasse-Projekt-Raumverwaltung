<template>
    <div class="min-h-screen">
        <AppHeader />
        <main class="mx-auto max-w-page p-8">
            <slot />
        </main>
        <ReservierungDialog />
    </div>
</template>
