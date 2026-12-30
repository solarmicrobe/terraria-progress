import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { checkManifest } from './check-inputs.js'

const original = execFileSync('git', ['show', '3d6528635d980d6907f37d4bafc2584478ad5974:package.json'], { encoding: 'utf8' })
const candidate = readFileSync(new URL('../package.json', import.meta.url), 'utf8')

test('only the exact Node and Yarn pins are allowed', () => {
  checkManifest(original, candidate)
  for (const change of [
    original,
    candidate.replace('26.13.1', '26.13.2'),
    candidate.replace('yarn@1.22.22', 'yarn@4.0.0'),
    candidate.replace('^2.2.6', '^2.2.7'),
    candidate.replace('node build/build.js', 'echo bypass'),
    candidate.replace('"private": true', '"private": false, "private": true')
  ]) {
    assert.throws(() => checkManifest(original, change), /Only the Phase 1 runtime pins/)
  }
})
