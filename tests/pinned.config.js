import { defineConfig } from '@playwright/test'
import base from './playwright.config.js'

export default defineConfig(base, {
  testMatch: ['**/*.spec.js', '**/visual.js'],
  snapshotPathTemplate: '{testDir}/snapshots/{arg}{ext}',
  outputDir: 'pinned/results',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'pinned/report' }]],
  workers: 2,
  use: {
    // Incremental redraws leave different rounded checkbox edges at 1920.
    launchOptions: { args: ['--disable-partial-raster'] },
    trace: 'retain-on-failure'
  }
})
