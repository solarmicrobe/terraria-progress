# Checklist interactions and saved progress

The tracked site and frozen rebuild of `3d6528635d980d6907f37d4bafc2584478ad5974`
showed the same three defects in Chromium 161.0.8219.4 on macOS arm64.
Clearing progress only resets the screen. An obsolete task can inflate the
counter. A missing task can appear checked while its selection is lost.

Follow the [reference setup](reference.md#reproduce-the-comparison) from
`tests/` and run the [behavior tests](../../tests/behavior.spec.js) against
the two site directories.

```sh
REFERENCE_DIR="$work/tracked/docs" CANDIDATE_DIR="$work/rebuilt/docs" npm test -- behavior.spec.js
```

Each build has its own cases with a fresh context per test. Run a subset by
adding `--grep B06` or `--grep B09`. Each defect has a passing reproduction
and a separate test named `desired` for the expected behavior. Only the final
desired assertion is marked with Playwright's `test.fail`. An unexpected pass
fails the run and needs review. A change in the observed behavior also fails
the corresponding reproduction.

## Interactions

- **B02** Check Slimes & Stones, check Housing, then uncheck Slimes & Stones.
  The count goes from 1 to 2 to 1, with a 3%, 6%, then 3% ring. Only
  Housing stays checked after reload.
- **B03** Check all 35 tasks. The ring turns green at 100% and shows the
  success state. Uncheck the last task (`wof`) to return to blue at 34 / 35
  and 97%. All seven heading keys stay false.
- **B04** With the partial save, hide, show and hide descriptions. All 35
  task descriptions and the one heading description follow the switch.
  Labels, selections, totals and stored progress stay intact. Reloading
  returns the switch to on and shows descriptions.
- **B05** Click each of the ten tip buttons once to open and again to dismiss.
  All list entries match the [inventory](../../tests/fixtures/inventory.json)
  in order. Neither click changes selections, totals or saved progress.
- **B06** Create the partial save, then click the trash can. The screen
  immediately shows no selections, 0 / 35 and a 0% ring. The stored value
  still contains the three true keys. Reload restores all three selections
  and 3 / 35. **B06 desired** expects no selections and 0 / 35 after reload.

## B09 saved checklists

The historical UI writes a boolean object under `progression` in IndexedDB
database `localforage`, store `keyvaluepairs`. A normal record contains
all 42 inventory keys. Only selected task keys are true. The partial save
selects `slimesandstones`, `Meteorite` and `fishforcreates`. The tests wait
for each UI write and derive both irregular records from this synthetic
save. They check the entire stored object, selected labels, count out of 35
and painted ring on two loads, after toggling `housing`, and after reload.

| Initial record | Both loads | After toggling Housing and reloading |
| --- | --- | --- |
| Fresh, no record | None selected, 0 and 0% | Only Housing true, 1 and 3% |
| Saved empty, check then uncheck Housing | All false, 0 and 0% | Only Housing true, 1 and 3% |
| Partial | Three selected, 3 and 9% | Partial plus Housing, 4 and 11% |
| Complete | All tasks selected, 35 and 100% | All except Housing, 34 and 97% |
| Partial plus `obsolete: true` | Three selected, 4 and 11% | Partial plus Housing, 5 and 14%. The extra key remains true |
| Partial without `housing` | Three selected, 3 and 9% | Only the partial selection survives, 3 and 9%. The key stays absent |

**B09 desired – obsolete keys** expects the restored count to include only
the three current tasks. The old key contributes an extra point on both
loads and after the toggle.

**B09 desired – missing task** expects checking Housing to add the key as
true and show 4 / 35 before and after reload. Instead, the fourth check
appears while the count drops to 2 / 35 and the ring to 6%. The 41-key
record stays unchanged and Housing reopens unchecked.
