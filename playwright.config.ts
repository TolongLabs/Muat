import { defineConfig, devices } from '@playwright/test'

const port = 3100
const baseURL = `http://127.0.0.1:${port}`
const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './e2e',
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  expect: { timeout: 20_000 },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: isCI
      ? `bun run build && bun run start --hostname 127.0.0.1 --port ${port}`
      : `bun run dev --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    timeout: 240_000,
    env: { AI_PROVIDER: 'fake' }
  }
})
