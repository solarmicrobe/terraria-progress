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
    // Leaving a hovered switch can cancel one transition and start another.
    // Wait for replacements as well. Image and font failures still propagate.
    while (true) {
      const active = document.getAnimations().filter(animation => animation.playState === 'running')
      if (!active.length) break
      await Promise.all(active.map(animation => animation.finished.catch(error => {
        if (error.name !== 'AbortError') throw error
      })))
    }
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

// The legacy header uses backface-visibility. Both faces have bounding
// boxes throughout the transition, so visibility alone cannot tell them apart.
export async function observeHeader (page) {
  await page.addInitScript(() => {
    const timeline = {}
    window.headerTimeline = timeline
    const observer = new MutationObserver(() => {
      const card = document.querySelector('header .card')
      if (!card) return
      if (timeline.mounted === undefined) {
        timeline.mounted = performance.now()
        const title = card.querySelector('h1')
        timeline.titleFirst = title.contains(document.elementFromPoint(innerWidth / 2, 50))
      }
      if (card.classList.contains('card--flipped')) {
        timeline.flip = performance.now()
        observer.disconnect()
        card.addEventListener('transitionend', event => {
          if (event.target === card && event.propertyName === 'transform') {
            timeline.duration = event.elapsedTime
            timeline.end = performance.now()
          }
        })
      }
    })
    observer.observe(document, { childList: true, subtree: true, attributes: true })
  })
}

export async function openJungle (page) {
  const { rows, popover } = controls(page)
  const item = inventory.find(item => item.key === 'jungle')
  const button = rows.nth(item.position - 1).getByRole('button')
  await button.evaluate(node => node.scrollIntoView({ block: 'center' }))
  await button.click()
  await expect(popover.getByRole('listitem')).toHaveText(item.tips)
  await settled(page)
}
