import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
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
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index' },
    rollupOptions: { output: { codeSplitting: false } },
  },
})
