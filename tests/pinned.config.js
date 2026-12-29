import { defineConfig } from '@playwright/test'
import base from './playwright.config.js'

export default defineConfig(base, {
  projects: [
    {
      name: 'chromium',
      testMatch: ['**/*.spec.js', '**/visual.js'],
      // Incremental redraws leave different rounded checkbox edges at 1920.
      use: { launchOptions: { args: ['--disable-partial-raster'] } }
    },
    { name: 'firefox', testMatch: '**/smoke.js', use: { browserName: 'firefox' } },
    { name: 'webkit', testMatch: '**/smoke.js', use: { browserName: 'webkit' } }
  ],
  snapshotPathTemplate: '{testDir}/snapshots/{arg}{ext}',
  outputDir: 'pinned/results',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'pinned/report' }]],
  workers: 2,
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' }
})
