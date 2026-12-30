import assert from 'node:assert/strict'
import { Server } from 'node:http'
import { createRequire } from 'node:module'

// The legacy dev entry point binds all interfaces and opens a browser by
// default. Limit this process to a temporary loopback port and suppress opn.
process.env.NODE_ENV = 'testing'
const listen = Server.prototype.listen
let server
Server.prototype.listen = function () {
  Server.prototype.listen = listen
  server = this
  return listen.call(this, 0, '127.0.0.1')
}
setTimeout(() => {
  console.error('Development server smoke check timed out')
  process.exit(1)
}, 60_000)
const require = createRequire(import.meta.url)
const dev = require('../build/dev-server.js')
await dev.ready
const origin = 'http://127.0.0.1:' + server.address().port
const page = await fetch(origin)
assert.equal(page.status, 200)
const html = await page.text()
assert.match(html, /id="app"/)
assert.match(html, /src="\/app\.js"/)
const bundle = await fetch(origin + '/app.js')
assert.equal(bundle.status, 200)
assert.match(bundle.headers.get('content-type'), /javascript/)
assert.ok((await bundle.text()).includes('webpack'))
console.log('Development page and bundle served on loopback')
dev.close()
process.exit(0) // Webpack 2 leaves file watchers running.
