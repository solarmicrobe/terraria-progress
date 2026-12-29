import { defineConfig } from '@playwright/test'

export default defineConfig({
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  updateSnapshots: 'none',
  use: {
    browserName: 'chromium',
    serviceWorkers: 'block',
    locale: 'en-US',
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1
  }
})
