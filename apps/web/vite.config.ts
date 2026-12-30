import { readFileSync } from 'node:fs'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const website = process.env.FREEIMG_WEBSITE === '1'

export default defineConfig({
  define: {
    __FREEIMG_WEBSITE__: JSON.stringify(website),
  },
  build: website
    ? {
        outDir: 'dist-container',
        rollupOptions: { output: { inlineDynamicImports: true } },
      }
    : {
        rollupOptions: { output: { inlineDynamicImports: true } },
      },
  plugins: [
    {
      name: 'freeimg-raw-wasm',
      enforce: 'pre',
      load(id) {
        const file = id.split('?')[0]
        if (file.endsWith('.wasm')) {
          const b64 = readFileSync(file).toString('base64')
          return `const s=atob(${JSON.stringify(b64)});export default Uint8Array.from(s,(c)=>c.charCodeAt(0))`
        }
      },
    },
    tanstackStart({ spa: { enabled: true } }),
    viteReact(),
  ],
})
