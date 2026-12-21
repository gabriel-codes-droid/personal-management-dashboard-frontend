import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // Google Search Console token. See GOOGLE_SETUP.md
  const verification = loadEnv(mode, process.cwd(), 'VITE_').VITE_GOOGLE_SITE_VERIFICATION

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'google-site-verification',
        transformIndexHtml: () => verification
          ? [{ tag: 'meta', attrs: { name: 'google-site-verification', content: verification }, injectTo: 'head' as const }]
          : [],
      },
    ],
    resolve: {
      alias: {
        '@': '/src'
      }
    }
  }
})
