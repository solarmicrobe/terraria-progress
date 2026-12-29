# Historical checklist reference

Use the tracked `docs/` at `3d6528635d980d6907f37d4bafc2584478ad5974` as the
proposed Phase 0 reference. In B01 and B10, the frozen rebuild matched its
rendered checklist, saved values and screenshots. This comparison covers two
local artifacts. It makes no claim about a live deployment.

For B01–B10, pinned screenshots, cross-browser smoke tests and CI, see
the [full Phase 0 comparison](comparison.md).

## Reproduce the comparison

Run from `tests/` with Node 26 and Yarn Classic 1.22.22. The test install uses
its own npm lockfile. The default run compares two fresh sessions against the
checkout's `docs/` and verifies the historical digest before opening it.

```sh
npm ci --ignore-scripts
npx playwright install chromium --only-shell
npm test
```

For the historical comparison, use a disposable environment with no secrets.
The build executes legacy code and deletes its output directory. Keep both
archives separate from the checkout. The measured run used a private copy
of a populated Yarn Classic cache with `--offline`. Set `BASELINE_CACHE` to
the absolute path of such a cache (the parent of `v6/`) for this mode. When
unset, the install downloads locked packages into a new cache.

```sh
set -e
rev=3d6528635d980d6907f37d4bafc2584478ad5974
work=$(mktemp -d)
mkdir "$work/tracked" "$work/rebuilt" "$work/home"
git -C .. archive "$rev" > "$work/source.tar"
for copy in tracked rebuilt
do
  tar -xf "$work/source.tar" -C "$work/$copy"
done
(
  cd "$work/rebuilt"
  set --
  if [ -n "${BASELINE_CACHE:-}" ]
  then
    cp -R "$BASELINE_CACHE" "$work/cache"
    set -- --offline
  fi
  env -i HOME="$work/home" PATH="$PATH" TMPDIR="$work" yarn install \
    --frozen-lockfile --ignore-scripts "$@" --cache-folder "$work/cache"
  env -i HOME="$work/home" PATH="$PATH" TMPDIR="$work" yarn build
)
export REFERENCE_DIR="$work/tracked/docs"
CANDIDATE_DIR="$work/rebuilt/docs" npm test
```

For another build, set `CANDIDATE_DIR` to the directory containing its
`index.html`, for example `CANDIDATE_DIR=/path/to/site npm test`. Retain
`REFERENCE_DIR` when the checkout no longer contains the original site.
The HTML report at `playwright-report/index.html` includes both sets of
screenshots and runtime error lists. Save it before rerunning. If the results
disagree, retain both directories and the report for owner review.

The server binds to loopback on an ephemeral port at `/terraria-progress/`.
Each comparison runs sequentially on that origin. Playwright fulfills
`https://abensur.me/terraria-progress/static/` assets from the selected
directory. The harness also checks the literal HTML and CSS URLs, including
the fallback font. It rejects other network requests. Service workers are
blocked.

## Build evidence

Measured on macOS 27.0.1 (26A434, arm64) with Node 26.13.1, npm 11.20.0,
Yarn 1.22.22 and Webpack 2.5.0. Yarn reported 2.52 s for the frozen offline
install and 4.44 s for the production build (2,970 ms in Webpack, build hash
`88e9e4d5ea3b4aebf259`). Yarn skipped a duplicate `esprima-fb` cache
destination and warned that scripts were disabled. Node logged 29 warnings
about missing exports in circular dependencies and DEP0060 for `util._extend`.

Sizes are bytes per file, with gzip measured using Node's `gzipSync` at
level 9. Source maps are excluded.

| File | Tracked raw | Tracked gzip | Rebuilt raw | Rebuilt gzip |
| --- | ---: | ---: | ---: | ---: |
| index.html | 748 | 388 | 748 | 388 |
| app CSS | 145311 | 31819 | 145311 | 31819 |
| element-icons TTF | 13248 | 7752 | 13248 | 7752 |
| app JS | 19964 | 8343 | 19964 | 8343 |
| manifest JS | 1534 | 874 | 1534 | 876 |
| vendor JS | 570818 | 143759 | 570817 | 143757 |

SHA-256 over the concatenated HTML, CSS, TTF and JS bytes, sorted by relative
file path, identifies each runtime artifact.

| Artifact | SHA-256 |
| --- | --- |
| Tracked | `bfab1f03726cea2f436cb442a02078be42a796c78a4dd136b6f687448b6410bb` |
| Rebuilt | `04b04ad9faf32f9956ac6ad908fa10e1e91c970233ad224057824525c00e5f14` |

The app bundle differs only in its source map filename. Its filename hash
changed from `4c4e14f351fd92191d83` to `159dd78446156a27f910`. The manifest
references this new name and its own map hash changed from
`34273dbb4eca6d8ee1df` to `db569c30b829feb77246`. The HTML reflects those
two renames. The vendor file kept its name but lost one backslash escaping
a slash inside a regular expression character class. The CSS and font are
byte-identical.

## Browser evidence

Playwright 1.66.1 used Chromium Headless Shell 161.0.8219.4 (revision 1260)
at 1280 × 800 CSS pixels, scale 1, en-US and system fonts. Full-page PNGs
(1280 × 1398) were byte-identical between artifacts for empty, restored
partial and restored four-task states. Two clean comparisons repeated these results with identical PNGs and no
page exceptions, console errors, missing assets or failed requests. Separate
disposable candidates failed B01 when the fallback font was removed, an
external image was added, or a stylesheet URL contained `unused/../` before
the CSS directory.

- **B01** matched all 42 rows in order, including labels, descriptions and tip
  positions. Both copies showed 35 unchecked tasks, seven headings, ten tip
  buttons and 0 / 35 with no saved record. The [inventory](../../tests/fixtures/inventory.json)
  also checks the checkout's source for case-sensitive keys, tips, links and
  Hardmode flags. Missing tip and link arrays are represented as empty arrays.
- **B10** used the historical UI to select Slimes & Stones, Collect Meteorites
  and Fish for crates. After each click the test waited for IndexedDB database
  `localforage`, store `keyvaluepairs`, key `progression` to contain the
  expected 42 booleans. Only `slimesandstones`, `Meteorite` and
  `fishforcreates` were true at handoff. Both loads in the same browser
  context restored those selections and 3 / 35. Selecting Housing and
  reloading restored the same three plus `housing` and 4 / 35.

This initial comparison covers B01 and B10 in one environment. The wider
viewport matrix and other cases remain outside this reference check.
