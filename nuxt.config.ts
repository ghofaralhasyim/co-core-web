// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: [
    '@nuxt/eslint',
    '@nuxt/icon',
    '@nuxtjs/color-mode',
    '@pinia/nuxt',
    '@pinia-plugin-persistedstate/nuxt',
  ],

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE ?? 'http://localhost:8080'
    }
  },

  css: [ '@/assets/css/tailwind.css', '@/assets/css/font.css'],

  colorMode: {
    classSuffix: '',
  },

  piniaPersistedstate: {
    storage: 'cookies',
  },

  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: [
        'zod',
        'jwt-decode',
        '@vue/devtools-core',
        '@vue/devtools-kit',
        'isomorphic-dompurify'
      ]
    }
  },
  nitro: {
    externals: {
      inline: ['unhead', 'hookable', 'entities']
    }
  },
})
