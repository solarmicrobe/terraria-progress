import { expect } from '@playwright/test'
import { candidate, historical, test } from './site.js'
import { controls, expectSelection, select, settled } from './checklist.js'

for (const [name, directory] of Object.entries({ historical, candidate })) {
  test(name + ' load, toggle and reload', async ({ browser, browserName, site }) => {
    console.log(browserName, browser.version(), name)
    await site(name, async (page, visit) => {
      await visit(directory)
      await settled(page)
      await expect(controls(page).checkboxes).toHaveCount(35)
      await expect(controls(page).counter).toHaveText('0 / 35')
      await select(page, 'housing', [])
      await page.reload()
      await settled(page)
      await expectSelection(page, ['housing'])
    })
  })
}
