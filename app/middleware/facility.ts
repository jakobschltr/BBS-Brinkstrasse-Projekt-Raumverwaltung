export default defineNuxtRouteMiddleware(async () => {
    const { laden, istFacility } = useRolle();
    await laden();
    if (!istFacility.value) return navigateTo('/');
});
