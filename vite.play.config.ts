import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Separate build for /play/ (the first-person game). It runs after the main
// site build and writes into the same dist/ without emptying it.
//
// Why not a second `input` in vite.config.ts: a multi-entry build changes how
// Rolldown splits and shares the site's chunks, and that left the lazily
// loaded OpenClaw case study rendering blank (caught by check:responsive).
// Two builds keep two independent module graphs, so the game can never
// change the site's bundle.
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
