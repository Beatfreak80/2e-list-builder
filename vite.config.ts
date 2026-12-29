import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const version = new Date().toISOString()

/** Writes version.json next to the build, so open apps can notice a new release. */
const versionFile = (): Plugin => ({
  name: 'version-file',
  apply: 'build',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) }) },
})

export default defineConfig({
  plugins: [react(), versionFile()],
  // Relative paths, so it works at any GitHub Pages address.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { port: 5174, strictPort: true },
})
