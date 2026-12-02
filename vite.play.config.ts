import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Separate build for /play/ (the first-person game). It runs after the main
// site build and writes into the same dist/ without emptying it.
//
// Two builds keep two independent module graphs, so the game can never change
// how the site's LCP-critical chunks are split or shared.
export default defineConfig({
  base: '/',
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    assetsDir: 'play-assets',
    rollupOptions: {
      input: fileURLToPath(new URL('./play/index.html', import.meta.url)),
      output: {
        manualChunks(id: string) {
          if (/[\\/]node_modules[\\/]three[\\/]/.test(id)) return 'three'
        },
      },
    },
  },
})
