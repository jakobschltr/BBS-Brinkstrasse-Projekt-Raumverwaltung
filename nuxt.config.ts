import tailwindcss from '@tailwindcss/vite';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    modules: [
        '@nuxtjs/supabase',
        '@pinia/colada-nuxt',
        '@pinia/nuxt',
        '@nuxt/fonts',
        '@nuxt/icon',
        '@nuxt/image',
        '@vueuse/nuxt',
    ],
    compatibilityDate: '2025-07-15',
    devtools: { enabled: true },

    css: ['~/assets/css/main.css'],

    app: {
        head: {
            htmlAttrs: { lang: 'de' },
            title: 'SensorTec Raumbuchung',
            link: [
                {
                    rel: 'icon',
                    type: 'image/svg+xml',
                    href: '/favicon.svg',
                },
                {
                    rel: 'icon',
                    href: '/favicon.ico',
                    sizes: '48x48',
                },
                {
                    rel: 'apple-touch-icon',
                    href: '/apple-touch-icon.png',
                },
            ],
        },
    },

    icon: {
        serverBundle: {
            collections: [
                'lucide',
                'simple-icons',
            ],
        },
    },

    // Schriften liegen lokal in app/assets/fonts (@font-face in main.css)
    fonts: {
        providers: {
            google: false,
            googleicons: false,
            bunny: false,
            fontshare: false,
            fontsource: false,
            adobe: false,
        },
    },

    vite: {
        plugins: [tailwindcss()],
    },

    supabase: {
        redirect: true,
        redirectOptions: {
            login: '/login',
            callback: '/auth/callback',
            saveRedirectToCookie: true,
        },
        cookieOptions: {
            maxAge: 60 * 60 * 8,
            sameSite: 'lax',
            secure:
                process.env.NODE_ENV ===
                'production',
        },
        clientOptions: {
            auth: {
                flowType: 'pkce',
                detectSessionInUrl: true,
                persistSession: true,
                autoRefreshToken: true,
            },
        },
    },
});
