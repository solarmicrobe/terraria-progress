import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'
import { candidate, historical, test } from './site.js'
import { controls, expectSelection, inventory, openJungle, partial, record, select, settled, toggle } from './checklist.js'

test.describe.configure({ mode: 'parallel' })

const complete = inventory.filter(item => item.kind === 'task').map(item => item.key)

async function compare (page, name, reuse = false) {
  await page.mouse.move(1, 1)
  await page.evaluate(() => window.scrollTo(0, 0))
  await settled(page)
  await snapshot(page, name, reuse)
}

async function snapshot (page, name, reuse = false) {
  const png = await page.screenshot({ fullPage: true, animations: 'disabled' })
  const file = name + '.png'
  // A selective update may write only the primary frame. Restores and
  // clears must still match, including when reusing the empty image.
  if (!reuse || test.info().config.updateSnapshots === 'none') {
    expect(png).toMatchSnapshot(file, { threshold: 0, maxDiffPixels: 0 })
  }
  // Pixelmatch can ignore anti-aliased edges. Require byte equality too.
  expect(png.equals(readFileSync(test.info().snapshotPath(file))), name).toBe(true)
}

for (const [build, directory] of Object.entries({ historical, candidate })) {
  for (const [width, height] of [[390, 844], [1280, 800], [1440, 900], [1920, 1080]]) {
    const states = ['empty', 'partial', 'complete', 'hidden', 'jungle']
    if (width === 390) states.push('title')
    for (const state of states) {
      const name = width + 'x' + height + '-' + state
      test(build + ' ' + name, async ({ site, browser }) => {
        expect(browser.version()).toBe('161.0.8219.4')
        await site(build, async (page, visit) => {
          await page.setViewportSize({ width, height })
          if (state === 'title') {
            await page.clock.install({ time: new Date('2025-01-01T00:00:00Z') })
            await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'))
          }
          await visit(directory)
          expect(await page.evaluate(() => [innerWidth, innerHeight, navigator.language, devicePixelRatio]))
            .toEqual([width, height, 'en-US', 1])
          const { flipped, clear, descriptionSwitch, descriptions } = controls(page)
          if (state === 'title') {
            await expect(flipped).toHaveCount(0)
            await expect(page.getByRole('heading', { name: 'Terraria Progress' })).toBeVisible()
            await snapshot(page, name)
            return
          }
          await settled(page)
          if (state === 'hidden') {
            await descriptionSwitch.click()
            await expect(descriptions).toHaveCount(0)
          }
          if (state === 'jungle') await openJungle(page)
          const keys = state === 'partial' ? partial : state === 'complete' ? complete : []
          for (const [index, key] of keys.entries()) {
            await select(page, key, keys.slice(0, index))
          }
          await compare(page, name)
          if (state === 'hidden' || state === 'jungle') return

          if (state === 'empty') {
            await select(page, 'housing', [])
            await toggle(page, 'housing')
            await expectSelection(page, [])
          }
          await page.reload()
          await settled(page)
          await expectSelection(page, keys)
          await compare(page, name, true)
          if (state === 'partial') {
            await clear.click()
            await expectSelection(page, [], record(partial))
            await compare(page, width + 'x' + height + '-empty', true)
          }
        })
      })
    }
  }
}
