import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`

/**
 * E2E runs against the production build (`vite preview`), the same artifact that is
 * deployed. Set E2E_BASE_URL to run against a deployed URL instead.
 */
// Baselines are only valid in the official container (scripts/visual.mjs sets PW_VISUAL).
const notHere = process.env.PW_VISUAL ? [] : [/@visual/]

export default defineConfig({
  testDir: './e2e',
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  ...(process.env.CI ? { workers: 2 } : {}),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [
    {
      name: 'desktop-chromium',
      grepInvert: [/@mobile/, ...notHere],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    // Chromium phone at 390×844 (PLANO §2.10 widths); Figma mobile frames are 414px.
    {
      name: 'mobile-chromium',
      grepInvert: [/@desktop/, ...notHere],
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
  ],
  ...(process.env.E2E_BASE_URL
    ? {}
    : {
        webServer: {
          command: 'pnpm build && pnpm preview',
          url: baseURL,
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
        },
      }),
})
