# Terraria Progress modernization plan

Preserve players’ saved progress while bringing the application and its advice up to date. Start by recording what the 2017 application does. Review technical changes against that record, then change the checklist deliberately.

This is a proposed sequence for the project owner to review. Only [Phase 0](phase-0.md) is specified in implementation detail. The phases describe outcomes and dependencies. They do not record ticket status or authorize releases.

## Delivery sequence

| Phase | Deliverable | Evidence needed to move on |
| --- | --- | --- |
| 0. Record the original | Reproducible browser tests, reference images, saved checklist fixtures and defect register | Two clean runs agree, deliberate regressions fail, and the reference choice is explained |
| 1. Pin the build | Pin Node 26 LTS and Yarn Classic, document clean installation, run the legacy build in CI | A fresh checkout builds and passes Phase 0 without changing checklist data or screenshots |
| 2. Replace the frontend tooling | Move from Webpack 2 and Babel 6 to a maintained build. Evaluate Vite with the framework upgrade | Production assets work at the deployment path, development reload works, and each visual difference has a disposition |
| 3. Upgrade the UI | Move to Vue 3 and evaluate Element Plus for the controls | A returning player can continue the same checklist. Keyboard, touch, popovers, progress and layout pass the baseline |
| 4. Protect saved progress | Define how checklist revisions reconcile saved keys, fix reset separately and test upgrades | Old saves load twice without loss or double counting. Reset persists. A rollback rehearsal can recover the original save |
| 5. Update Terraria progression | Publish a versioned, source-checked route in the checklist, starting with a pre-Hardmode revision | Reviewers can trace each change to a game version and see its effect on existing saves and totals |
| 6. Improve usability | Address measured accessibility and responsive layout problems in focused changes | Recheck the affected flows, compare accessibility results and explain intentional visual changes |

Phase 1 starts after the reference is accepted. The earlier local builds on Node 24 and 26 used a frozen lockfile with install scripts and optional dependencies disabled. Confirm the supported install procedure in a clean environment before making it the default.

At the start of Phase 2, try one production build with the existing UI. If separating Phases 2 and 3 requires an unsupported intermediate stack, combine the migration into one reviewable release with separate build and UI checkpoints. Keep the original content and storage format throughout. Preserve the original host and path assumptions until the deployment destination is confirmed. Moving to a different origin requires a separate data-transfer plan.

Content research can begin once Phase 0 freezes the inventory. Phase 4 can proceed independently of the UI work after Phase 0 if the changes are isolated. Integrate both before shipping revised content. A confirmed defect can be fixed sooner in its own change with a failing reproduction.

## Phase 5 — Update the game advice

The [original checklist](../src/progression.json) ends at Wall of Flesh. It contains 35 tasks and seven headings, all marked pre-Hardmode. Treat correcting this route and extending it through Hardmode as separate editorial decisions.

**Proposed first target.** Cover vanilla Desktop 1.4.5.x in an ordinary world, with both Corruption and Crimson routes. [Re-Logic’s 1.4.5 announcement and hotfix notes](https://forums.terraria.org/index.php?threads/terraria-1-4-5-bigger-boulder-available-now.145773/) establish the release family. Confirm the exact stable patch at the start of the audit and record it in the published guide. Check platform differences before claiming console or mobile coverage. Exclude mods and special seeds from the first pass.

### 5A. Audit and revise the existing route

1. Inventory all 42 records by case-sensitive key. For each, record keep, revise, move, split, merge or retire, the reason, the supporting release note or mechanics reference, the applicable version and the save mapping. Review descriptions, tips, links and order alongside titles.
2. Start with the advice most likely to send a player down the wrong path. Check `blitzkrieg` for the Crimson equivalent of Shadow Orbs, `Meteorite` for the impact trigger, mining requirements and explosives, and `fishforcreates` for the claim that opening saved crates in Hardmode yields Hardmode ores. Verify these against the target patch before writing replacement instructions.
3. Walk a new player through both world routes. Distinguish prerequisites, recommended preparation and optional encounters. Mark the point where defeating Wall of Flesh changes the world. Write original concise instructions and keep a source for each changed mechanic.
4. Compare the old and new lists by key. Review added, removed and reordered tasks, totals by route and the result for a returning player. Keep copy corrections separate from changes to what counts as completion.

### 5B. Decide how far to extend the route

Proposed extension for review — early Hardmode equipment and world changes, mechanical bosses, Plantera, Golem, the Lunatic Cultist, pillars and Moon Lord. Verify prerequisites and separate optional bosses and events before committing the order. An exhaustive collectible list, class builds and a world selector are separate product decisions.

**Decide before changing totals.** Should the main counter track a selected world route, all checklist entries, or required milestones only? The proposed default counts applicable route tasks and shows optional goals separately. Show sample totals for both world types and a previously complete save before accepting that rule. Until then, retain the legacy counter.

### Save and content acceptance

- Preserve keys for unchanged goals, including `Meteorite` and the spelling of `fishforcreates`. Changing a label must never clear completion. Give new goals unique keys and start them unchecked.
- Map renamed goals explicitly. For a split or merge, document which completions the old evidence justifies. Keep unrecognized entries recoverable and exclude them from active totals. Never infer completion from position or display text.
- Validate unique keys, valid references, route membership, heading exclusion and reachable prerequisites. Replay empty, partial and complete saves for each supported route. Explain any drop from 100% with the newly applicable tasks.
- Retain the original reference suite. Update the current expectations only for reviewed differences, with a reason tied to the content audit. A player should be able to tell which game version the guide covers and why their count changed.

## Review and rollback

For each phase, record the input revision, behavior expected to change, checks run, before/after evidence, remaining risk and how to revert. Keep the previous static build available. For storage changes, verify that reverting the application also leaves progress readable. A successful build alone cannot establish that.

Use [GitHub Issues](https://github.com/solarmicrobe/terraria-progress/issues) for delivery and workboard claims. Link each independently deliverable change to one project outcome and its prerequisites. Record the local review, verified integration commit and checks before closing the issue. The project owner accepts the outcome after reviewing the evidence.
