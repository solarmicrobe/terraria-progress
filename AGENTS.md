# Terraria Progress

For /sdlc:* work, start at [bootstrap-context](agent-control/bootstrap-context.yaml).
Use its required entrypoints and load only the requested stage’s routes.
Use the SDLC release including ai-sdlc PR 20 or equivalent for GitHub ownership checks.

- The [plan](documentation/modernization.md) describes the proposed outcome.
  [Phase 0](documentation/phase-0.md) defines the regression baseline. Confirm accepted
  scope before implementation. Use synthetic saves and preserve checklist keys.
- Use GitHub Issues in `solarmicrobe/terraria-progress` for delivery and coordination.
  Verify the target explicitly because this repository is a fork. Keep private evidence local.
- Use /sdlc:deliver for an authorized item and /sdlc:implement for bounded changes.
  Follow [handoff policy](agent-control/handoff-profile.yaml) for fresh specialists and receipts.
- Use Conventional Commits on local `master`. Treat agent policy as source.
  Fetch `origin/master`, compare committed revisions in a clean tree, and return a local
  review summary. Recheck both revisions before an approved fast-forward push.
  [Control planes](agent-control/control-planes.yaml) and [integration policy](agent-control/post-merge.yaml)
  govern review and explicit issue closeout.
- Run `yarn lint` for application changes. Run `yarn build` in a disposable copy.
  It rewrites tracked output in `docs/`. Keep human documentation in `documentation/`.
  Record missing checks until Phase 0 supplies browser coverage.
