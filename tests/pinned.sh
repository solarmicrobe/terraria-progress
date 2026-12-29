#!/bin/sh
set -eu

# Run after npm ci --ignore-scripts in tests/. No network, host credentials
# or writable application mounts. Only the report directory is writable in CI.
image=mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e4815b5ff11cda4a541946976a4d75be8ad3aa034198628327e1e251067d79e
reference=${REFERENCE_DIR:-$PWD/../docs}
candidate=${CANDIDATE_DIR:-$PWD/../docs}
for site in "$reference" "$candidate"; do
  [ -f "$site/index.html" ] || { echo "Missing $site/index.html" >&2; exit 1; }
done
mkdir -p pinned
mode=ro
if [ "${1:-}" = "--update" ]; then
  [ -z "${CI:-}" ] || { echo "Snapshot updates are disabled in CI" >&2; exit 1; }
  [ "$#" = 2 ] || { echo "Supply one historical screenshot name" >&2; exit 1; }
  case "$2" in
    ''|*[!a-z0-9-]*) echo "Invalid snapshot name" >&2; exit 1 ;;
  esac
  mode=rw
  set -- visual.js --grep "historical $2\$" --update-snapshots=changed
fi

exec docker run --rm --init --platform linux/amd64 --network none --shm-size=1g \
  --user "$(id -u):$(id -g)" -e HOME=/tmp -e CI \
  -v "$PWD:/suite/tests:ro" -v "$PWD/pinned:/suite/tests/pinned" \
  -v "$PWD/snapshots:/suite/tests/snapshots:$mode" \
  -v "$PWD/../src/progression.json:/suite/src/progression.json:ro" \
  -v "$reference:/reference:ro" -e REFERENCE_DIR=/reference \
  -v "$candidate:/candidate:ro" -e CANDIDATE_DIR=/candidate \
  -w /suite/tests "$image" node node_modules/playwright/cli.js test -c pinned.config.js "$@"
