#!/bin/sh
set -eu

reference=3d6528635d980d6907f37d4bafc2584478ad5974
candidate=$(git rev-parse HEAD)
echo "Comparing $reference with $candidate"
case "${1:-}" in
  '') probe=false ;;
  --probe-missing-font) probe=true ;;
  *) echo "Unknown comparison option" >&2; exit 1 ;;
esac

# Archive only validated inputs. In particular, never seed candidate output
# from docs/ or include local package manager configuration.
set -- src build config static index.html .babelrc .postcssrc.js .eslintrc.js .eslintignore yarn.lock
node -e 'require("node:assert/strict").equal(process.versions.node, "26.13.1")'
node check-inputs.js "$reference" "$candidate" "$@"
node --test check-drift.js
[ "$(yarn --version)" = 1.22.22 ] || { echo "Use Yarn Classic 1.22.22" >&2; exit 1; }

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/tracked" "$work/rebuilt" "$work/home"
git -C .. archive "$reference" docs > "$work/reference.tar"
git -C .. archive "$candidate" "$@" package.json tests/dev-smoke.js tests/package.json > "$work/candidate.tar"
tar -xf "$work/reference.tar" -C "$work/tracked"
tar -xf "$work/candidate.tar" -C "$work/rebuilt"
(
  cd "$work/rebuilt"
  set --
  if [ -n "${BASELINE_CACHE:-}" ]; then
    cp -R "$BASELINE_CACHE" "$work/cache"
    set -- --offline
  fi
  isolated() {
    env -i HOME="$work/home" PATH="$PATH" TMPDIR="$work" "$@"
  }
  isolated yarn install --frozen-lockfile --ignore-scripts "$@" --cache-folder "$work/cache"
  isolated yarn lint
  isolated node tests/dev-smoke.js
  isolated yarn build
)
export REFERENCE_DIR="$work/tracked/docs" CANDIDATE_DIR="$work/rebuilt/docs"
if [ "$probe" = true ]; then
  mv "$CANDIDATE_DIR"/static/fonts/*.ttf "$work/"
  sh pinned.sh reference.spec.js -g B01
else
  sh pinned.sh
fi
