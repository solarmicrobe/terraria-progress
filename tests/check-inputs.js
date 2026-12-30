import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

export function checkManifest (original, candidate) {
  // Compare the entire file, including duplicate keys that JSON.parse would hide.
  const expected = original.replace(
    '  "engines": {\n    "node": ">= 4.0.0",',
    '  "packageManager": "yarn@1.22.22",\n  "engines": {\n    "node": "26.13.1",\n    "yarn": "1.22.22",'
  )
  assert.notEqual(expected, original)
  assert.ok(candidate === expected, 'Only the Phase 1 runtime pins may change in package.json')
}

if (import.meta.main) {
  const [reference, candidate, ...inputs] = process.argv.slice(2)
  const git = (...args) => execFileSync('git', ['-C', '..', ...args], { encoding: 'utf8' })
  const baseline = '625886fe6301bb39b84a554bfc8bd53f41a901bd'
  git('diff', '--exit-code', '--name-status', reference, candidate, '--', ...inputs, 'docs')
  git('diff', '--exit-code', '--name-status', baseline, candidate, '--', 'tests/snapshots', 'tests/fixtures')
  checkManifest(git('show', reference + ':package.json'), git('show', candidate + ':package.json'))
  assert.equal(git('show', candidate + ':.nvmrc'), '26.13.1\n')
  assert.equal(git('status', '--porcelain', '--untracked-files=normal'), '', 'Compare from a clean checkout')
}
