export default defineNuxtRouteMiddleware(async () => {
    const user = useSupabaseUser();
    const id = user.value?.sub;
    if (!id) return navigateTo('/login');
    const cache = useQueryCache();
    const eintrag = cache.ensure(profilQuery(useSupabaseClient(), id, user.value?.email));
    const { data } = await cache.refresh(eintrag);
    if (data?.rolle !== 'facility_management') return navigateTo('/');
});
