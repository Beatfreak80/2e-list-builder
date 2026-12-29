import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/ui',
  fullyParallel: true,
  timeout: 20_000,
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:4174/', permissions: ['clipboard-read', 'clipboard-write'] },
  webServer: { command: 'npx vite build && npx vite preview --port 4174 --strictPort', url: 'http://localhost:4174/' },
})
