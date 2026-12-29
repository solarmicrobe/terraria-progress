# Screen and keyboard baseline

The [reference site](reference.md) at `3d6528635d980d6907f37d4bafc2584478ad5974`
supplies the [21 reviewed images](../../tests/snapshots/). The tests compare
each build separately to these images. They use synthetic saves.

## Reproduce

Run from `tests/` with Node 26, npm and a Docker engine that supports
Linux AMD64. The first invocation pulls the pinned image. The browser
container runs offline as the calling user with read-only site mounts.

```sh
npm ci --ignore-scripts
sh pinned.sh screen.spec.js visual.js
```

The default sites are the checkout's `docs/`. To compare the two historical
artifacts, use the [disposable build steps](reference.md#reproduce-the-comparison)
and pass absolute paths to the directories containing `index.html`.

```sh
REFERENCE_DIR="$work/tracked/docs" CANDIDATE_DIR="$work/rebuilt/docs" sh pinned.sh screen.spec.js visual.js
```

Omit both file names for the [full pinned suite](comparison.md). Open
`pinned/report/index.html` for the run report, timings, geometry and axe JSON.
Check `pinned/results/` for failure traces and image differences. Save these
directories before rerunning. The host command `npm test` exercises the
screen cases without comparing host-rendered pixels to Linux snapshots.

[The runner](../../tests/pinned.sh) pins the AMD64 manifest of Playwright
1.66.1 on Ubuntu Noble, including its system fonts. The image has Node
26.15.1 and Chromium Headless Shell 161.0.8219.4 (revision 1260).
The app requests Avenir, Helvetica, Arial, then sans-serif. Fontconfig
resolves Arial to Liberation Sans. The browser uses en-US and scale 1.

[The visual tests](../../tests/visual.js) compare full-page PNGs with zero
pixel tolerance and require identical bytes. With Chromium's incremental
redraws, repeated 1920 × 1080 runs varied at the curved checkbox borders
even on the same site. Run `sh pinned.sh visual.js -g 1920 --repeat-each=2`
without `--disable-partial-raster` in [the config](../../tests/pinned.config.js)
to investigate. Full rasterization keeps the comparison exact.

## Image review

| CSS viewport | Checklist columns | Jungle tip |
| --- | ---: | --- |
| 390 × 844 | 1 | Above the trigger |
| 1280 × 800 | 2 | Below the trigger |
| 1440 × 900 | 3 | Above the trigger |
| 1920 × 1080 | 4 | Below the trigger |

The empty, three-task, complete, descriptions-hidden and open **Venture
into jungle** images show the expected layout at all four sizes. The
stopwatch, announcement box, trash can and tip icons render. Text wraps
within the columns. Checked text is pale, italic and struck through,
particularly noticeable with all 35 checked. The popover covers nearby
rows while open and stays within the page. Mobile replaces the title
with controls. Desktop shows both together. A separate mobile title
capture pauses the clock before navigation.

The tracked site and the frozen rebuild matched the same images at all
four sizes. Reloading a saved empty, partial or complete checklist matches
the corresponding image. Clearing partial progress matches empty immediately.
[B06](behavior.md) explains why the saved record remains partial.

## B07 and B08

[The screen cases](../../tests/screen.spec.js) use real time. At 390 × 844
the title initially takes pointer hits, then the back face takes them.
The switch hides and restores descriptions on both visits. Checking and
unchecking Housing produces a saved all-false record. Reloading that
record skips the fresh 1.5 s delay. The trash can clears a new selection.

The observer measures from card insertion through storage startup to the
flip class, then records the transform transition end. In one pinned run
on an ARM Mac emulating AMD64, the tracked site took 2,011 ms fresh and
20 ms returning. The rebuild took 1,996 ms and 22 ms. Both transitions
lasted 0.8 s. The test allows up to one extra second for startup and event
scheduling, and 1 ms of timer rounding on the fresh delay.

At 1023, 1024, 1439, 1440, 1659 and 1660 CSS pixels the rows occupied
1, 2, 2, 3, 3 and 4 distinct horizontal positions respectively.
Neither artifact showed horizontal page overflow, row scroll dimensions
larger than the row box or overlapping row fragments. These geometry
checks cannot detect every clipped glyph.

## Keyboard and axe

At 1280 × 800, Tab reaches only the ten tip buttons before leaving the
page. Enter opens the first tip and Space dismisses it. The counter stays
at zero. Keyboard users cannot tab to tasks, the description switch or
the trash can.

axe-core 4.14.1 reported the same violations in both builds. The default
and open-tip views lack a document language (serious), have 13 images
without alternative text (critical) and disable zoom (moderate). Opening
the jungle tip adds content outside landmarks (moderate). Color contrast
needs manual review. These scans record findings without setting an
accessibility threshold.

## Change one reference image

Keep the before and after PNGs, a diff, the reason and affected test IDs
for review. Use the historical site as input. The normal mount is read-only
and the runner refuses updates in CI. Select one image by filename stem.

```sh
sh pinned.sh --update 390x844-title
git diff --stat -- snapshots/
sh pinned.sh visual.js -g 390x844-title
```

Review the changed image and rerun the full comparison before committing.
