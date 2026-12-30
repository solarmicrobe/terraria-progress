# [Terraria Checklist](https://abensur.me/terraria-progress/)

A Terraria progression checklist webapp

See the [modernization plan](documentation/modernization.md) and
[Phase 0 regression specification](documentation/phase-0.md) before changing the build or checklist.

## Check a clean build

Use Node 26.13.1 and Yarn Classic 1.22.22 on a disposable host without
credentials. Follow the [clean checkout instructions](documentation/baseline/comparison.md#run-from-a-clean-checkout)
to install, lint, smoke test the dev server and compare production output
with the historical site. Running `yarn build` directly rewrites tracked
files in `docs/`.

## TODO (All contributions are welcome)

  - Add more endgame content.
  - Include links with resource for each item.
  - Filter by hardmode.
  - Toggle world type (corruption/crimson)

