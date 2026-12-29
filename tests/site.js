import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { globSync, readFileSync, realpathSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { expect, test as base } from '@playwright/test'

const mount = '/terraria-progress/'
const deployed = 'https://abensur.me' + mount

export const historical = resolve(process.env.REFERENCE_DIR || '../docs')
export const candidate = resolve(process.env.CANDIDATE_DIR || '../docs')

// A default run can use the checkout only while docs/ is the original site.
function verifyHistoricalSite () {
  const hash = createHash('sha256')
  for (const file of globSync('**/*.{html,js,css,ttf}', { cwd: historical }).sort()) {
    hash.update(readFileSync(join(historical, file)))
  }
  expect(hash.digest('hex'), 'Set REFERENCE_DIR to docs/ from 3d65286')
    .toBe('bfab1f03726cea2f436cb442a02078be42a796c78a4dd136b6f687448b6410bb')
}

function asset (root, url) {
  // Only the pinned site's static file layout is allowed. Never search by basename.
  if (!url.startsWith(deployed) ||
      !/^static\/(js\/[\w.-]+\.js|css\/[\w.-]+\.css|fonts\/[\w.-]+\.ttf)$/.test(url.slice(deployed.length))) {
    throw new Error('Unexpected asset URL: ' + url)
  }
  const file = join(root, url.slice(deployed.length))
  if (realpathSync(file) !== file) throw new Error('Unexpected symlink: ' + file)
  return file
}

async function checkPaths (page, root) {
  // Check literal attributes separately from resolved network URLs. Also check the
  // fallback font, which Chromium can skip when it uses the embedded WOFF.
  const urls = await page.locator('link[rel=stylesheet], script[src]').evaluateAll(nodes =>
    nodes.map(node => node.getAttribute('href') || node.getAttribute('src')))
  expect(urls.some(url => url.endsWith('.css'))).toBe(true)
  expect(urls.some(url => url.endsWith('.js'))).toBe(true)
  for (const url of urls) {
    const file = asset(root, url)
    if (!file.endsWith('.css')) continue
    const css = readFileSync(file, 'utf8')
    for (const [, path] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (!path.startsWith('data:')) asset(root, path)
    }
  }
}

export const test = base.extend({
  site: async ({ browser }, use, testInfo) => {
    verifyHistoricalSite()
    let index
    const server = createServer((request, response) => {
      if (request.method !== 'GET' || request.url !== mount || !index) {
        response.writeHead(404).end()
        return
      }
      response.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' })
      response.end(index)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port + mount

    async function run (name, exercise) {
      let root
      const context = await browser.newContext()
      const page = await context.newPage()
      const failures = []
      context.on('weberror', error => failures.push(String(error.error())))
      context.on('console', message => {
        if (message.type() === 'error') failures.push(message.text())
      })
      context.on('requestfailed', request => failures.push(request.url() + ' ' + request.failure().errorText))
      context.on('response', response => {
        if (!response.ok()) failures.push(response.status() + ' ' + response.url())
      })
      await context.routeWebSocket('**/*', socket => {
        failures.push('Unexpected WebSocket: ' + socket.url())
        return socket.close()
      })
      await context.route('**/*', async route => {
        const request = route.request()
        const url = request.url()
        if (url === origin && request.method() === 'GET' && request.isNavigationRequest()) {
          return route.continue()
        }
        try {
          if (request.method() !== 'GET') throw new Error('Unexpected method: ' + request.method())
          await route.fulfill({ path: asset(root, url) })
        } catch (error) {
          failures.push(String(error))
          await route.abort()
        }
      })

      async function visit (directory) {
        root = realpathSync(directory)
        const entry = join(root, 'index.html')
        expect(realpathSync(entry)).toBe(entry)
        index = readFileSync(entry)
        await page.goto(origin)
        expect(failures).toEqual([])
        await checkPaths(page, root)
      }

      try {
        return await exercise(page, visit)
      } finally {
        await context.close()
        await testInfo.attach(name + '-runtime-errors', {
          body: JSON.stringify(failures), contentType: 'application/json'
        })
        expect(failures).toEqual([])
      }
    }

    try {
      await use(run)
    } finally {
      server.close()
    }
  }
})
