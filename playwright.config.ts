import { defineConfig, devices } from '@playwright/test'

const PORT = 5173
const VIEWPORT_PORTRAIT = { width: 360, height: 640 }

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
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: VIEWPORT_PORTRAIT } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: VIEWPORT_PORTRAIT } },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
})
