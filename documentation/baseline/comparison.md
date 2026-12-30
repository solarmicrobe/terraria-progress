# Compare the committed build with Phase 0

The accepted reference is the [checked-in site](reference.md) at
`3d6528635d980d6907f37d4bafc2584478ad5974`. The candidate is built
from the commit at `HEAD`. Both artifacts are local.

## Run from a clean checkout

Use a full Git checkout and a disposable host without credentials, with
Docker supporting Linux AMD64. The legacy tools execute old dependencies
even with install scripts disabled. A temporary home and empty environment
except for PATH and temporary paths reduce exposure but do not isolate
host files. Use a trusted PATH.

From the repository root, with nvm installed, run

```sh
nvm install
nvm use
tools=$(mktemp -d)
npm install --prefix "$tools" --ignore-scripts yarn@1.22.22
export PATH="$tools/node_modules/.bin:$PATH"
node --version   # v26.13.1
yarn --version   # 1.22.22
cd tests
npm ci --ignore-scripts
sh compare.sh
```

[compare.sh](../../tests/compare.sh) requires a clean tree, checks the
production inputs against the historical revision and allows only the
exact Node and Yarn metadata changes in the root manifest. It checks images
and fixtures against the accepted Phase 0 commit `625886f`. It extracts
historical `docs/` and committed candidate inputs into separate temporary
directories. The candidate starts without built assets. In that copy the
script runs

```sh
yarn install --frozen-lockfile --ignore-scripts
yarn lint
node tests/dev-smoke.js
yarn build
```

The smoke check starts the same entry point as `yarn dev`, disables browser
launch and binds only to a temporary loopback port. It requests the page and
compiled app bundle. The production comparison runs the pinned browser suite
with snapshot updates disabled. Expect 84 cases including six expected
failures and 21 images checked against each site. The script removes both
temporary copies on exit. Set `BASELINE_CACHE` to an absolute path to a
populated Yarn cache containing `v6/` for an offline legacy install. The
test install and first Docker pull need their own caches or network access.

Use `sh pinned.sh` to compare two sessions against the
checkout's historical `docs/`. For another candidate, keep the two
[reference directories](reference.md#reproduce-the-comparison) and run

```sh
REFERENCE_DIR="$work/tracked/docs" CANDIDATE_DIR=/absolute/path/to/site sh pinned.sh
```

Both directories must contain `index.html`. B01 also compares the checkout's
`src/progression.json` to the original inventory. Keep that inventory and
the synthetic save fixtures available through migration. Changes to
production inputs beyond the approved pins require revisiting the guard.

## Coverage and findings

- [B01 and B10](reference.md) check the inventory, assets and historical
  handoff. The saved selection survives two loads and a further toggle.
- [B02–B06 and B09](behavior.md) cover toggles, completion, descriptions,
  tips, reset and six storage states. Fresh, saved empty, partial, complete,
  obsolete-key and missing-key records are synthetic. Both sites retain
  three defects. Clear leaves the old save, an obsolete true key inflates
  the count and a newly checked missing task disappears on reload. Each
  has a passing reproduction and an expected failure per site. An unexpected
  pass requires review.
- [B07, B08 and visual checks](visual.md) cover the mobile flip, six
  breakpoint widths, keyboard access, axe and 21 exact reference images per
  artifact. Restored and cleared screens reuse matching images. Keyboard
  access is limited to tips and axe records violations. Contrast and
  individual glyph clipping still need manual review.
- [Smoke tests](../../tests/smoke.js) check load, Housing selection, saved
  booleans and reload in Firefox and WebKit. The full behavior and pixel
  matrix runs only in Chromium. These checks do not cover physical devices
  or real player saves.

The first full comparison on Linux AMD64 under emulation used Playwright
1.66.1 with Chromium Headless Shell 161.0.8219.4, Firefox 162.0.1 and
WebKit 27.2. All 84 outcomes matched expectations in 6.1 minutes, including
six expected failures. No unexpected runtime errors or missing assets
appeared. Both sites matched every reference image byte for byte.

A repeat under high host load hit the 60 s timeout while selecting tasks
for the historical 1920 × 1080 complete frame. The trace shows a click at
row index 30 when time expired, followed by a refused loopback request
during teardown. The same case previously took 12.6 s. Candidate B09
partial also slowed from 10.7 to 56.7 s. Keep the timeout visible and
require two successful comparisons before sign-off.

The frozen build took 4.14 s on macOS arm64 with Node 26.13.1 and Yarn
1.22.22 after a 2.33 s offline install. Both runtime digests matched the
[recorded artifacts](reference.md#build-evidence), including the bundle
name and escaping differences. The same duplicate cache, disabled scripts,
circular dependencies and deprecated API warnings appeared. Values below
are bytes, summed after compressing each file separately with Node gzip
level 9, excluding source maps. They set no performance budget.

| Asset | Tracked raw | Tracked gzip | Rebuilt raw | Rebuilt gzip |
| --- | ---: | ---: | ---: | ---: |
| JS | 592316 | 152976 | 592315 | 152976 |
| CSS | 145311 | 31819 | 145311 | 31819 |

## Prove the failure signals

From `tests/`, run `node --test check-drift.js` to check that unrelated
manifest edits fail. Run `sh compare.sh --probe-missing-font` to repeat
the committed build and move the fallback font out of the temporary
candidate alone. Require B01 to fail with the missing candidate TTF path
after loading the historical site. A zero exit or any other error does
not prove detection. Save the report before running the clean comparison.

For additional Phase 0 probes, start with the [two temporary archives](reference.md#reproduce-the-comparison)
and export `REFERENCE_DIR="$work/tracked/docs"`. Copy the unmodified
`$work/rebuilt/docs` into a **different** temporary directory for each row.
Set `CANDIDATE_DIR` to that copy. Change only that directory. Save
`pinned/report/` and `pinned/results/` between runs.

| Change in disposable copy | Command from tests/ | Observed failure |
| --- | --- | --- |
| Append `main b { color: magenta !important }` to the app CSS | `sh pinned.sh visual.js -g 'candidate 1280x800-empty'` | 24,176 changed pixels, actual and difference PNGs |
| Replace `slimesandstones` with `renamedTask` in the app JS | `sh pinned.sh reference.spec.js -g B10` | Slimes & Stones missing from restored labels even though the total was three |
| Move the fallback TTF out of `static/fonts/` | `sh pinned.sh reference.spec.js -g B01` | Missing `element-icons.b02bdc1.ttf` during the CSS path check |

Restore the clean candidate with `export CANDIDATE_DIR="$work/rebuilt/docs"`
and run `sh pinned.sh` twice. Each invocation starts a fresh offline container.

## Review evidence

[CI](../../.github/workflows/baseline.yml) runs the normal comparison on
master pushes and manual dispatches. The runner mounts snapshots read-only
and Playwright disables updates. On test failure, download
`baseline-failure` within seven days for the HTML report, traces, screenshots
and generated image diffs. Locally, open `pinned/report/index.html` and
inspect `pinned/results/` before rerunning.

Before integration, fetch `origin/master` and independently review the
exact committed `origin/master..master` range locally in a clean tree.
Record both SHAs, integrity and comparison results, expected failures,
any changed images and the review disposition. Recheck both revisions
before an approved fast-forward push. Repeat review and verification if
either changed. CI follows integration.

For a [selective snapshot update](visual.md#change-one-reference-image),
retain the before and after images and their visual diff from the failing
comparison. Record the reason, affected test IDs and image names, review
the diff, then rerun the entire comparison. Never refresh all references
to silence an unexplained failure.
