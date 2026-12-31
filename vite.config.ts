import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// One self-contained index.html, so the app runs anywhere without a server.
// ASCII output keeps special characters escaped, which some hosts require.
export default defineConfig({ esbuild: { charset: 'ascii' }, plugins: [react(), viteSingleFile()], build: { target: 'es2021', assetsInlineLimit: 1e8 } })
