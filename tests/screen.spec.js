import { expect } from '@playwright/test'
import axe from 'axe-core'
import { candidate, historical, test } from './site.js'
import { controls, expectSelection, observeHeader, openJungle, progression, select, settled, toggle } from './checklist.js'

async function report (name, data) {
  await test.info().attach(name, { body: JSON.stringify(data, null, 2), contentType: 'application/json' })
}

async function hit (locator) {
  return locator.evaluate(node => {
    const box = node.getBoundingClientRect()
    return node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
  })
}

async function mobileHeader (page, returning) {
  const { clear, descriptionSwitch, descriptions } = controls(page)
  const title = page.getByRole('heading', { name: 'Terraria Progress' })
  if (!returning) {
    expect(await hit(title)).toBe(true)
    expect(await hit(clear)).toBe(false)
    expect(await hit(descriptionSwitch)).toBe(false)
  }
  await settled(page)
  await page.waitForFunction(() => window.headerTimeline.end !== undefined, null, { timeout: 5000 })
  const timing = await page.evaluate(() => window.headerTimeline)
  await report(returning ? 'returning' : 'fresh', timing)
  expect(timing.titleFirst).toBe(true)
  expect(timing.duration).toBe(0.8)
  const delay = timing.flip - timing.mounted
  if (returning) expect(delay).toBeLessThan(1000)
  else {
    expect(delay).toBeGreaterThanOrEqual(1499)
    expect(delay).toBeLessThan(2500)
  }
  expect(await hit(title)).toBe(false)
  expect(await hit(clear)).toBe(true)
  expect(await hit(descriptionSwitch)).toBe(true)
  await descriptionSwitch.click()
  await expect(descriptions).toHaveCount(0)
  await descriptionSwitch.click()
  await expect(descriptions.first()).toBeVisible()
}

async function layout (page) {
  return controls(page).rows.evaluateAll(rows => {
    const fragments = rows.flatMap((row, index) =>
      [...row.getClientRects()].map(rect => ({ rect, row: index + 1 })))
    const columns = [...new Set(fragments.map(({ rect }) => Math.round(rect.x)))]
    const overlap = []
    for (const [index, { rect, row }] of fragments.entries()) {
      for (const other of fragments.slice(index + 1)) {
        if (rect.x < other.rect.right && rect.right > other.rect.x &&
            rect.y < other.rect.bottom && rect.bottom > other.rect.y) {
          overlap.push([row, other.row])
        }
      }
    }
    return {
      width: innerWidth,
      columns,
      overflow: document.documentElement.scrollWidth - innerWidth,
      clipped: rows.flatMap((row, index) =>
        row.scrollWidth > row.clientWidth || row.scrollHeight > row.clientHeight ? [index + 1] : []),
      overlap
    }
  })
}

for (const [build, directory] of Object.entries({ historical, candidate })) {
  test.describe(build, () => {
    test('B07 – mobile title flips to usable controls on fresh and saved visits', async ({ site }) => {
      await site(build, async (page, visit) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await observeHeader(page)
        await visit(directory)
        await mobileHeader(page, false)
        expect(await progression(page)).toBeUndefined()
        await select(page, 'housing', [])
        await toggle(page, 'housing')
        await expectSelection(page, [])
        await page.reload()
        await mobileHeader(page, true)
        await expectSelection(page, [])
        await select(page, 'housing', [])
        const { clear, counter, selected } = controls(page)
        await clear.click()
        await expect(counter).toHaveText('0 / 35')
        await expect(selected).toHaveCount(0)
      })
    })

    test('B08 – resize across each column breakpoint', async ({ site }) => {
      await site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        for (const [width, count] of [[1023, 1], [1024, 2], [1439, 2], [1440, 3], [1659, 3], [1660, 4]]) {
          await page.setViewportSize({ width, height: 900 })
          await settled(page)
          const result = await layout(page)
          await report('layout-' + width, result)
          expect(result.columns).toHaveLength(count)
          expect(result).toMatchObject({ width, overflow: 0, overlap: [], clipped: [] })
        }
      })
    })

    test('keyboard access', async ({ site }) => {
      await site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        const { tips, popover, counter } = controls(page)
        // Walk the complete tab order, including the boundary at browser chrome.
        for (let index = 0; index < 10; index++) {
          await page.keyboard.press('Tab')
          await expect(tips.nth(index)).toBeFocused()
          if (index === 0) {
            await page.keyboard.press('Enter')
            await expect(popover).toBeVisible()
            await page.keyboard.press('Space')
            await expect(popover).toHaveCount(0)
          }
        }
        await page.keyboard.press('Tab')
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
        await expect(counter).toHaveText('0 / 35')
      })
    })

    test('axe – default and open jungle tip', async ({ site }) => {
      await site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        await page.addScriptTag({ content: axe.source })
        for (const view of ['default', 'jungle']) {
          if (view === 'jungle') await openJungle(page)
          const results = await page.evaluate(() => window.axe.run())
          expect(results.testEngine.version).toBe(axe.version)
          await test.info().attach(view, { body: JSON.stringify(results), contentType: 'application/json' })
        }
      })
    })
  })
}
