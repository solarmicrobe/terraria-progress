#!/bin/sh
set -eu

# Phase 0 only. Check the committed inputs and the checkout before rebuilding.
rev=3d6528635d980d6907f37d4bafc2584478ad5974
set -- src build config static index.html .babelrc .postcssrc.js package.json yarn.lock docs
git -C .. diff --exit-code "$rev" HEAD -- "$@"
git -C .. diff --exit-code "$rev" -- "$@"

[ "$(node -p 'process.versions.node.split(".")[0]')" = 26 ]
[ "$(yarn --version)" = 1.22.22 ]

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/tracked" "$work/rebuilt" "$work/home"
git -C .. archive "$rev" > "$work/source.tar"
for copy in tracked rebuilt
do
  tar -xf "$work/source.tar" -C "$work/$copy"
done
(
  cd "$work/rebuilt"
  set --
  if [ -n "${BASELINE_CACHE:-}" ]; then
    cp -R "$BASELINE_CACHE" "$work/cache"
    set -- --offline
  fi
  env -i HOME="$work/home" PATH="$PATH" TMPDIR="$work" yarn install \
    --frozen-lockfile --ignore-scripts "$@" --cache-folder "$work/cache"
  env -i HOME="$work/home" PATH="$PATH" TMPDIR="$work" yarn build
)
export REFERENCE_DIR="$work/tracked/docs" CANDIDATE_DIR="$work/rebuilt/docs"
sh pinned.sh
