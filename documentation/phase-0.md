# Phase 0 specification — Capture the original checklist

The [modernization plan](modernization.md) starts with one question. Can we detect a change to the player’s checklist, saved progress or screen before replacing any part of the application?

**Scope.** Build a black-box browser suite against revision `3d6528635d980d6907f37d4bafc2584478ad5974` on `master`. Keep application code, dependencies, root lockfile, checklist content and checked-in site unchanged. Use synthetic saves only. No fixes, deployment or redesign belong in this phase.

## 1. Establish the reference

1. Extract the pinned revision twice into clean temporary directories. Keep [the committed site](../docs/index.html) intact in one. In the other, install with Yarn 1.22.22 and the frozen lockfile, then run the production build on Node 26. Record exact runtime versions, install flags, warnings, duration and asset sizes. [The build](../build/build.js) removes existing output before writing it.
2. Serve both locally at the same origin and `/terraria-progress/` path, switching the served directory between runs. Intercept the absolute asset URLs for `https://abensur.me/terraria-progress/` and fulfill them from the selected directory. Reject unexpected external requests. Check the original asset paths separately so the test server cannot hide broken deployment URLs.
3. Run the same fixtures, assertions and screenshots against each. The application bundle hashes differ. Compare rendered content, network failures, storage and pixels before explaining the difference. Record the chosen revision, artifact hashes and any discrepancy in `documentation/baseline/reference.md`.
4. Use the checked-in site as the proposed historical reference. If the builds disagree on player-visible behavior, preserve both results and ask the project owner which behavior to carry forward. Do not claim either copy matches a live deployment without verifying it.

## 2. Build an independent test harness

Put Playwright, its own manifest and lockfile, a local static server, fixtures and tests under `tests/`. Keep expected content independent of the candidate build. Capture a reviewed inventory from [the original data](../src/progression.json) with key, kind, position, label, description, tips, links and Hardmode flag. Compare future data against this fixture, never against a second read of the candidate file.

Provide documented commands from `tests/` for a clean install, running the suite, comparing the two artifacts and explicitly updating selected screenshots. Allow a later build directory to replace the candidate without changing test cases. Run the normal comparison in CI with snapshot writing disabled. Store expected images in version control and upload actual images, diffs, traces and reports on failure.

Use browser-visible labels, roles and text where available. Keep fallback selectors for unlabeled controls in one helper. Use a fresh browser context per case except where a test deliberately carries storage forward. Wait for saved state and UI transitions to settle. Do not add test hooks to the original app.

## 3. Acceptance cases

| ID | Exercise | Evidence to collect |
| --- | --- | --- |
| B01 | Open the site with empty storage | All assets load under the expected path. Record browser errors and failed requests. Verify 42 ordered records, 35 checkboxes, seven headings, ten tip triggers and a 0 / 35 counter |
| B02 | Check one task, check a second, undo one and reload | Counts go 1, 2, 1 and remain 1. The same task stays checked. The ring reflects rounded values of 3%, 6% and 3% |
| B03 | Complete every task, then uncheck one | 35 / 35 shows the success indicator. 34 / 35 leaves success. Headings never count |
| B04 | Hide and restore descriptions | Task and heading descriptions follow the switch where present. Labels, checked state and totals stay intact. Record the switch state after reload |
| B05 | Open and dismiss each tip | Match the tip text to the inventory. Check whether interacting with a tip also toggles the underlying task and record any defect |
| B06 | Clear a persisted partial checklist, then reload | Check immediate state, stored value and restored count separately. Reproduce or dismiss the suspected reset defect |
| B07 | Visit on mobile with fresh and returning storage | Observe the title and controls before and after the initial flip. Verify controls are usable and record returning-user timing |
| B08 | Resize across 1024, 1440 and 1660 CSS pixels | Check one pixel below and at each breakpoint. Column counts change from 1 to 2, 2 to 3 and 3 to 4. Record clipping or overlap |
| B09 | Load each saved checklist fixture and reopen it | Record selected keys, displayed total, ring and stored value. Identify stale-key counting, missing entries or lost progress |
| B10 | Save in the historical app and switch to the candidate | With the same origin and browser context, verify exact selections and totals on two loads. Toggle another task and verify it survives a reload |

The expected values come from [App.vue](../src/App.vue) and [Tip.vue](../src/components/Tip.vue). Verify them in the browser. If current behavior contradicts an expectation, preserve the reproduction and classify the discrepancy before declaring the baseline green.

### Storage fixtures

Capture the actual LocalForage record named `progression` after a UI interaction. Use its observed database, store and value shape. Confirm the asynchronous write has finished before navigating. Distinguish absent storage from a saved all-false object because the header uses different timing.

| Fixture | Setup |
| --- | --- |
| Fresh and saved empty | No record, then a separate record created by checking and unchecking one task |
| Partial | Select `slimesandstones`, `Meteorite` and `fishforcreates` through the UI |
| Complete | Select all 35 tasks and leave headings false |
| Obsolete key | Extend the partial record with one unknown true key |
| Missing key | Remove one unchecked task key from the partial record, then try checking it |

The [reset handler](../src/App.vue#L108) clears memory without an explicit storage write. The [restore handler](../src/App.vue#L89) counts truthy saved keys without checking current task membership. Both are hypotheses until reproduced. For each confirmed defect, record steps, observed and desired behavior, browser and test ID. Assert the observed result explicitly and link a separate expected-failure case to the desired result. An unexpected pass needs review.

## 4. Capture visual and supporting evidence

Use one pinned Chromium build and OS image with fixed fonts, locale, device scale and viewport. Capture the full checklist at 390 × 844, 1280 × 800, 1440 × 900 and 1920 × 1080. At each size capture settled empty, partial, complete, descriptions hidden and a named open tip. Add a mobile title image before the flip. Use a controlled clock for that frame and test the real transition separately.

Compare restored and cleared states to their corresponding images when visually identical. Keep distinct snapshots if they differ. Start with exact comparisons in the pinned environment. Document any tolerance with a reproducible reason. Review the initial images for readable text, correct columns, icons, header and popover placement.

Run a Firefox and WebKit smoke test for loading, toggling and reload. Record an axe scan of the default view and open tip, keyboard access to controls, production build duration and raw and compressed JS/CSS sizes excluding source maps. Treat measurements as reference values until a budget is agreed.

## 5. Prove the suite works

- Run twice from clean contexts in the pinned environment. Require identical reference images, repeatable functional results and no unexplained errors or missing assets.
- In disposable candidates, separately change a visible style, break a saved key and remove an asset. Confirm the screenshot, persistence and asset checks each fail for the intended reason. Restore the clean candidate and rerun.
- Report the reference decision, checks passed, known failures, browser versions, coverage gaps and reproduction commands. Verify a clean checkout can reproduce the comparison and that the original source, lockfile and `docs/` still match the pinned revision.
- Require a before/after diff, reason and affected test IDs for any later baseline update. Keep the original inventory and historical save fixtures available across the migration.

**First implementation step.** Serve the two copies locally and run B01 and B10 with the partial fixture. Resolve any reference mismatch before generating the remaining images. Phase 1 can begin once the suite and reference evidence have been reviewed.
