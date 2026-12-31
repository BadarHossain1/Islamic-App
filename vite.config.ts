import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** While developing, run the files in api/ the way Vercel does. Alerts are kept in memory only. */
const devApi = (): Plugin => ({
  name: 'dev-api', apply: 'serve',
  async configureServer(server) {
    if (process.env.VITEST) return
    const { generateVAPIDKeys } = await import('web-push')
    const keys = generateVAPIDKeys()
    process.env.NODE_ENV = 'development'
    process.env.VAPID_PUBLIC_KEY ??= keys.publicKey; process.env.VAPID_PRIVATE_KEY ??= keys.privateKey
    process.env.VAPID_SUBJECT ??= 'https://localhost'; process.env.CRON_SECRET ??= 'dev'
    server.middlewares.use('/api', async (req, res) => {
      const name = /^\/(config|subscribe|done|test|tick)(\?|$)/.exec(req.url ?? '')?.[1]
      const run = name ? (await server.ssrLoadModule(`/api/${name}.ts`))[req.method ?? ''] : undefined
      if (!run) { res.statusCode = 404; return res.end() }
      const chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer)
      const out: Response = await run(new Request(`http://localhost/api${req.url}`, { method: req.method, headers: req.headers as Record<string, string>, body: chunks.length ? Buffer.concat(chunks) : undefined }))
      res.statusCode = out.status; out.headers.forEach((v, k) => res.setHeader(k, v)); res.end(await out.text())
    })
  },
})

export default defineConfig({
  plugins: [
    react(), devApi(),
    VitePWA({
      strategies: 'injectManifest', srcDir: 'src', filename: 'sw.ts', injectRegister: null, registerType: 'autoUpdate',
      injectManifest: { globPatterns: ['**/*.{js,css,html,woff2,svg,png}'], globIgnores: ['audio/**'] },
      manifest: {
        id: '/', name: 'Noor', short_name: 'Noor', description: 'Prayer times for Bangladesh, tasbeeh, duas, surahs and something new to learn every day.',
        start_url: '/', scope: '/', display: 'standalone', background_color: '#141c35', theme_color: '#141c35', lang: 'en', categories: ['lifestyle', 'education'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [{ name: 'Tasbeeh', url: '/tasbeeh' }, { name: 'Prayer times', url: '/prayer' }, { name: 'Duas', url: '/duas' }],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0])
