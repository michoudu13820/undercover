import { defineConfig, devices } from '@playwright/test'

const PORT = 5173
/** Build de production (`vite preview`) : seul lieu où le service worker existe (NF-002). */
const PORT_PRODUCTION = 4173
const VIEWPORT_PORTRAIT = { width: 360, height: 640 }
const SPEC_PWA = /pwa\.spec\.ts/

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  globalTimeout: 600000,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: SPEC_PWA,
      use: { ...devices['Desktop Chrome'], viewport: VIEWPORT_PORTRAIT },
    },
    {
      name: 'webkit',
      testIgnore: SPEC_PWA,
      use: { ...devices['Desktop Safari'], viewport: VIEWPORT_PORTRAIT },
    },
    {
      name: 'pwa',
      testMatch: SPEC_PWA,
      use: {
        ...devices['Desktop Chrome'],
        viewport: VIEWPORT_PORTRAIT,
        baseURL: `http://localhost:${PORT_PRODUCTION}`,
      },
    },
  ],
  webServer: [
    {
      command: `npm run dev -- --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run build && npx vite preview --port ${PORT_PRODUCTION} --strictPort`,
      url: `http://localhost:${PORT_PRODUCTION}`,
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
})
