import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'

export const inventory = JSON.parse(readFileSync(new URL('./fixtures/inventory.json', import.meta.url)))
export const partial = ['slimesandstones', 'Meteorite', 'fishforcreates']

// Keep selectors for the legacy controls in one place. Element UI hides its
// native inputs, so click a visible label and inspect the underlying checked state.
export function controls (page) {
  const main = page.getByRole('main')
  const banner = page.getByRole('banner')
  return {
    rows: main.getByRole('listitem'),
    labels: main.locator('b'),
    descriptions: main.locator('small:visible'),
    descriptionSwitch: banner.locator('label'),
    descriptionInput: banner.locator('input'),
    clear: banner.locator('.clearProgression img'),
    ring: banner.locator('.el-progress-circle__path'),
    success: banner.locator('.el-progress.is-success'),
    popover: page.locator('.el-popover:visible'),
    checkboxes: main.locator('input[type=checkbox]'),
    selected: main.locator('label:has(input[type=checkbox]:checked) b'),
    headings: main.getByRole('heading', { level: 2 }),
    tips: main.getByRole('button'),
    counter: banner.locator('b'),
    flipped: page.locator('header .card--flipped')
  }
}

export async function settled (page) {
  await controls(page).flipped.waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(image => image.decode()))
    await Promise.all(document.getAnimations().map(animation => animation.finished))
  })
}

export async function progression (page) {
  const { origins } = await page.context().storageState({ indexedDB: true })
  const db = origins.find(origin => origin.origin === new URL(page.url()).origin)
    ?.indexedDB.find(database => database.name === 'localforage')
  const store = db?.stores.find(store => store.name === 'keyvaluepairs')
  expect(store, 'LocalForage must be initialized').toBeDefined()
  return store.records.find(record => record.key === 'progression')?.value
}

export function record (keys) {
  return Object.fromEntries(inventory.map(({ key }) => [key, keys.includes(key)]))
}

export async function expectSelection (page, keys, saved = record(keys), total = keys.length) {
  const { counter, selected } = controls(page)
  await expect(counter).toHaveText(total + ' / 35')
  const labels = inventory.filter(item => keys.includes(item.key)).map(item => item.label)
  await expect(selected).toHaveText(labels, { useInnerText: true })
  await expect.poll(() => progression(page)).toStrictEqual(saved)
}

export async function toggle (page, key) {
  const item = inventory.find(item => item.kind === 'task' && item.key === key)
  const label = controls(page).labels.nth(item.position - 1)
  await expect(label).toHaveText(item.label, { useInnerText: true })
  // Some labels contain a tip button. Click the start of the task text.
  await label.click({ position: { x: 4, y: 5 } })
}

export async function select (page, key, previous) {
  await toggle(page, key)
  await expectSelection(page, [...previous, key])
}
