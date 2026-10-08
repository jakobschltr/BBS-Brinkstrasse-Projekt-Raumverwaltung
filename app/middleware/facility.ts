export default defineNuxtRouteMiddleware(() => {
    if (!useRolle().istFacility.value) return navigateTo('/');
});
