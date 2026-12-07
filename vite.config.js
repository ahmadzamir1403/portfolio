import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

function portfolioSsgPlugin() {
  return {
    name: 'portfolio-ssg',
    handleHotUpdate({ file, server }) {
      if (file.endsWith('src/data/projects.js') || file.endsWith('src/renderPage.js')) {
        server.ws.send({ type: 'full-reload' })
      }
    },
    transformIndexHtml: {
      order: 'post',
      async handler(html, ctx) {
        const mod = ctx.server
          ? await ctx.server.ssrLoadModule('/src/renderPage.js')
          : await import('./src/renderPage.js')
        let output = html.replace('<!--APP_HTML-->', mod.renderPage())

        if (ctx.bundle) {
          const cssBlocks = []
          for (const [fileName, asset] of Object.entries(ctx.bundle)) {
            if (asset.type === 'asset' && fileName.endsWith('.css')) {
              cssBlocks.push(String(asset.source))
              const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
              output = output.replace(
                new RegExp(`<link\\s+rel="stylesheet"[^>]*href="/?${escaped}"[^>]*>\\s*`, 'g'),
                '',
              )
              delete ctx.bundle[fileName]
            }
          }
          if (cssBlocks.length) {
            output = output.replace('</head>', `<style>${cssBlocks.join('\n')}</style>\n  </head>`)
          }
        }

        return output
      },
    },
  }
}

export default defineConfig({
  plugins: [
    portfolioSsgPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Ahmad Zamir — Portfolio',
        short_name: 'Ahmad Zamir',
        description:
          'Ahmad Zamir — Computer Science student at UiTM building full-stack web apps, desktop utilities, and workflow tools.',
        lang: 'en',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        theme_color: '#0b0e13',
        background_color: '#0b0e13',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,html,webmanifest}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /^\/(images|projects)\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'portfolio-media',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-css',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
})
