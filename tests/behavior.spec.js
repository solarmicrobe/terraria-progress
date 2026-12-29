import { expect } from '@playwright/test'
import { candidate, historical, test } from './site.js'
import { controls, expectSelection, inventory, partial, progression, record, select, settled, toggle } from './checklist.js'

const tasks = inventory.filter(item => item.kind === 'task').map(item => item.key)

async function checkRing (page, total) {
  await settled(page)
  const { ring, success } = controls(page)
  await expect(ring).toBeVisible()
  // The historical SVG suppresses percentage text. Read the painted fraction
  // after the stroke transition, using the dash length set by Element UI.
  const painted = await ring.evaluate(path => {
    const style = getComputedStyle(path)
    const fraction = 1 - parseFloat(style.strokeDashoffset) / parseFloat(style.strokeDasharray)
    return { percent: Math.round(100 * fraction), stroke: style.stroke }
  })
  expect(painted).toEqual({
    percent: Math.round(100 * total / 35),
    stroke: total === 35 ? 'rgb(19, 206, 102)' : 'rgb(32, 160, 255)'
  })
  await expect(success).toHaveCount(total === 35 ? 1 : 0)
}

async function fill (page, keys) {
  for (const [index, key] of keys.entries()) {
    await select(page, key, keys.slice(0, index))
  }
}

async function checkDescriptions (page, shown) {
  await settled(page)
  const { descriptionInput, labels, descriptions, rows } = controls(page)
  await expect(descriptionInput).toBeChecked({ checked: shown })
  await expect(labels).toHaveText(inventory.map(item => item.label), { useInnerText: true })
  const described = inventory.filter(item => shown && item.description)
  await expect(descriptions).toHaveText(described.map(item => '- ' + item.description))
  const positions = await rows.evaluateAll(items => items.flatMap((row, index) =>
    row.querySelector('small')?.checkVisibility() ? [index + 1] : []))
  expect(positions).toEqual(described.map(item => item.position))
  await expectSelection(page, partial)
}

// Modify only a synthetic save already created through the historical UI.
async function replaceProgression (page, value) {
  await page.evaluate(saved => new Promise((resolve, reject) => {
    const request = indexedDB.open('localforage')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('keyvaluepairs', 'readwrite')
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
      transaction.objectStore('keyvaluepairs').put(saved, 'progression')
      db.close()
    }
  }), value)
  expect(await progression(page)).toStrictEqual(value)
}

const obsolete = { name: 'obsolete key', keys: partial }
const missing = { name: 'missing key', keys: partial }
const fixtures = [
  { name: 'fresh', keys: [] },
  { name: 'saved empty', keys: [] },
  { name: 'partial', keys: partial },
  { name: 'complete', keys: tasks },
  obsolete,
  missing
]

async function seed (page, visit, { name, keys }) {
  await visit(historical)
  await settled(page)
  expect(await progression(page)).toBeUndefined()
  if (name === 'fresh') return
  if (name === 'saved empty') {
    await select(page, 'housing', [])
    await toggle(page, 'housing')
    await expectSelection(page, [])
  } else {
    await fill(page, keys)
  }
  const saved = await progression(page)
  if (name === 'obsolete key') saved.obsolete = true
  if (name === 'missing key') delete saved.housing
  if (name === 'obsolete key' || name === 'missing key') await replaceProgression(page, saved)
  return saved
}

for (const [build, directory] of Object.entries({ historical, candidate })) {
  test.describe(build, () => {
    test('B02 – toggle two tasks, undo the first and reload', async ({ site }) => {
      await site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        await select(page, 'slimesandstones', [])
        await checkRing(page, 1)
        await select(page, 'housing', ['slimesandstones'])
        await checkRing(page, 2)
        await toggle(page, 'slimesandstones')
        await expectSelection(page, ['housing'])
        await checkRing(page, 1)
        await page.reload()
        await checkRing(page, 1)
        await expectSelection(page, ['housing'])
      })
    })

    test('B03 – only all 35 tasks show success', async ({ site }) => {
      await site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        await fill(page, tasks)
        await checkRing(page, 35)
        await toggle(page, 'wof')
        await expectSelection(page, tasks.filter(key => key !== 'wof'))
        await checkRing(page, 34)
      })
    })

    test('B04 – descriptions reset to shown on reload', async ({ site }) => {
      await site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        await fill(page, partial)
        await checkDescriptions(page, true)
        for (const shown of [false, true, false]) {
          await controls(page).descriptionSwitch.click()
          await checkDescriptions(page, shown)
        }
        await page.reload()
        await checkDescriptions(page, true)
      })
    })

    test('B05 – opening and dismissing all ten tips preserves progress', async ({ site }) => {
      await site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        await fill(page, partial)
        const { rows, popover, tips } = controls(page)
        await expect(tips).toHaveCount(10)
        for (const item of inventory.filter(item => item.tips.length)) {
          const button = rows.nth(item.position - 1).getByRole('button')
          await button.click()
          await expect(popover.getByRole('listitem')).toHaveText(item.tips)
          await expectSelection(page, partial)
          await button.click()
          await expect(popover).toHaveCount(0)
          await expectSelection(page, partial)
        }
      })
    })

    async function cleared (site) {
      return site(build, async (page, visit) => {
        await visit(directory)
        await settled(page)
        await fill(page, partial)
        const { clear, selected, counter } = controls(page)
        await clear.click()
        await expect(selected).toHaveCount(0)
        await expect(counter).toHaveText('0 / 35')
        await checkRing(page, 0)
        const saved = await progression(page)
        await page.reload()
        await settled(page)
        return {
          saved,
          total: await counter.innerText(),
          selected: await selected.allInnerTexts(),
          reopened: await progression(page)
        }
      })
    }

    test('B06 – clear leaves the partial record and reload restores it', async ({ site }) => {
      const saved = record(partial)
      expect(await cleared(site)).toEqual({
        saved,
        total: '3 / 35',
        selected: inventory.filter(item => partial.includes(item.key)).map(item => item.label),
        reopened: saved
      })
    })

    test('B06 desired – reload stays empty after clear', async ({ site }) => {
      const result = await cleared(site)
      test.fail(true, 'B06 – clear only resets memory')
      expect([result.total, result.selected]).toEqual(['0 / 35', []])
    })

    for (const fixture of fixtures) {
      test('B09 – ' + fixture.name + ' on reopen, toggle and reload', async ({ site }) => {
        await site(build, async (page, visit) => {
          const saved = await seed(page, visit, fixture)
          const { keys } = fixture
          const overcount = fixture.name === 'obsolete key' ? 1 : 0
          await visit(directory)
          for (let load = 1; load <= 2; load++) {
            if (load === 2) await page.reload()
            await checkRing(page, keys.length + overcount)
            if (saved) {
              await expectSelection(page, keys, saved, keys.length + overcount)
            } else {
              await expect(controls(page).selected).toHaveCount(0)
              await expect(controls(page).counter).toHaveText('0 / 35')
              expect(await progression(page)).toBeUndefined()
            }
          }

          await toggle(page, 'housing')
          if (fixture === missing) {
            // The check appears, but the counter drops and the save never gains housing.
            await checkRing(page, 2)
            await expectSelection(page, [...partial, 'housing'], saved, 2)
            await page.reload()
            await checkRing(page, 3)
            await expectSelection(page, partial, saved)
            return
          }
          const updated = keys.includes('housing') ? keys.filter(key => key !== 'housing') : [...keys, 'housing']
          const next = { ...(saved || record([])), housing: updated.includes('housing') }
          await expectSelection(page, updated, next, updated.length + overcount)
          await checkRing(page, updated.length + overcount)
          await page.reload()
          await checkRing(page, updated.length + overcount)
          await expectSelection(page, updated, next, updated.length + overcount)
        })
      })
    }

    test('B09 desired – obsolete keys do not count', async ({ site }) => {
      const total = await site(build, async (page, visit) => {
        await seed(page, visit, obsolete)
        await visit(directory)
        await settled(page)
        return controls(page).counter.innerText()
      })
      test.fail(true, 'B09 – restored total includes an obsolete true key')
      expect(total).toBe('3 / 35')
    })

    test('B09 desired – checking a missing task adds it to the save', async ({ site }) => {
      const result = await site(build, async (page, visit) => {
        await seed(page, visit, missing)
        await visit(directory)
        await settled(page)
        await toggle(page, 'housing')
        await settled(page)
        const total = await controls(page).counter.innerText()
        const saved = await progression(page)
        await page.reload()
        await settled(page)
        return { total, saved, reopened: await controls(page).counter.innerText() }
      })
      test.fail(true, 'B09 – missing task selection disappears on reload')
      expect(result).toEqual({ total: '4 / 35', saved: record([...partial, 'housing']), reopened: '4 / 35' })
    })
  })
}
