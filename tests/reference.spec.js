import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'
import { test, historical, candidate } from './site.js'
import { controls, expectSelection, inventory, partial, progression, select, settled } from './checklist.js'

async function capture (page, name) {
  await settled(page)
  const png = await page.screenshot({ fullPage: true, animations: 'disabled' })
  await test.info().attach(name, { body: png, contentType: 'image/png' })
  return png
}

test('B01 – empty checklist matches the original inventory', async ({ site }) => {
  // Links and Hardmode flags aren't rendered. Check the checkout's data against
  // the same independent fixture used for both browser runs.
  const source = JSON.parse(readFileSync(new URL('../src/progression.json', import.meta.url)))
  const records = source.map(({ key, isSubtitle, label, desc, tips = [], links = [], isHardmode }, index) => ({
    position: index + 1, key, kind: isSubtitle ? 'heading' : 'task', label, description: desc, tips, links, isHardmode
  }))
  expect(records).toEqual(inventory)

  async function empty (name, directory) {
    return site(name, async (page, visit) => {
      await visit(directory)
      const png = await capture(page, name + '-empty')
      expect(await progression(page)).toBeUndefined()
      const { rows, checkboxes, headings, tips, counter, selected } = controls(page)
      await expect(rows).toHaveCount(42)
      await expect(checkboxes).toHaveCount(35)
      await expect(selected).toHaveCount(0)
      await expect(headings).toHaveCount(7)
      await expect(tips).toHaveCount(10)
      await expect(counter).toHaveText('0 / 35')
      const rendered = await rows.evaluateAll(items => items.map((row, index) => ({
        position: index + 1,
        kind: row.querySelector('h2') ? 'heading' : 'task',
        label: row.querySelector('b').innerText.trim(),
        description: row.querySelector('small')?.innerText.replace(/^-\s*/, '') || '',
        hasTips: !!row.querySelector('button')
      })))
      expect(rendered).toEqual(inventory.map(({ position, kind, label, description, tips }) =>
        ({ position, kind, label, description, hasTips: tips.length > 0 })))
      return png
    })
  }

  const original = await empty('historical', historical)
  const other = await empty('candidate', candidate)
  expect(other.equals(original), 'Empty checklist images differ').toBe(true)
})

test('B10 – historical progress survives two loads and another selection', async ({ site }) => {
  async function transfer (name, directory) {
    return site(name, async (page, visit) => {
      await visit(historical)
      await settled(page)
      for (const [index, key] of partial.entries()) {
        await select(page, key, partial.slice(0, index))
      }

      await visit(directory)
      await settled(page)
      await expectSelection(page, partial)
      await page.reload()
      const restored = await capture(page, name + '-partial')
      await expectSelection(page, partial)

      await select(page, 'housing', partial)
      await page.reload()
      const updated = await capture(page, name + '-updated')
      await expectSelection(page, [...partial, 'housing'])
      return { restored, updated }
    })
  }

  const original = await transfer('historical', historical)
  const other = await transfer('candidate', candidate)
  expect(other.restored.equals(original.restored), 'Restored checklist images differ').toBe(true)
  expect(other.updated.equals(original.updated), 'Updated checklist images differ').toBe(true)
})
