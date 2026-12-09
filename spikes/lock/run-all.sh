#!/usr/bin/env bash
# Spike 4647-1-lock: runs every lock probe under plain Node and under Electron's Node.
# Usage: NODE_BIN=<node executable> ELECTRON_BIN=<electron executable> bash run-all.sh [label=path ...]
# The label=path arguments are extra directories for fs-types.mjs (the OS temp dir is always included).
# Both executables must be native paths (on Windows, as `node -p process.execPath` prints them).
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
node_bin="${NODE_BIN:?set NODE_BIN to the node executable}"
electron_bin="${ELECTRON_BIN:?set ELECTRON_BIN to the electron executable}"
reps="${KILL_REPS:-20}"

log() { printf '%s [run-all] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"; }

run_node() { log "node: $*"; "$node_bin" "$@"; }
run_electron() { log "electron (ELECTRON_RUN_AS_NODE=1): $*"; ELECTRON_RUN_AS_NODE=1 "$electron_bin" "$@"; }

log "== versions"
run_node -p "JSON.stringify({node: process.versions.node, sqlite: process.versions.sqlite, platform: process.platform + '-' + process.arch})"
run_electron -p "JSON.stringify({electron: process.versions.electron, node: process.versions.node, sqlite: process.versions.sqlite, platform: process.platform + '-' + process.arch})"

log "== fs-types"
run_node "$here/fs-types.mjs" "$@"
run_electron "$here/fs-types.mjs" "$@"

log "== lock-run (holder and tryer under the same runtime)"
run_node "$here/lock-run.mjs"
run_electron "$here/lock-run.mjs"

log "== owner-run (owner and cleaner under the same runtime)"
run_node "$here/owner-run.mjs"
run_electron "$here/owner-run.mjs"

log "== lock-cross (holder Electron, tryer Node)"
run_node "$here/lock-cross.mjs" "$electron_bin" "$node_bin"
log "== lock-cross (holder Node, tryer Electron)"
run_node "$here/lock-cross.mjs" "$node_bin" "$electron_bin"

log "== kill-latency, $reps repetitions each"
log "-- tryer Node, holder Node"
run_node "$here/kill-latency.mjs" "$node_bin" "$reps"
log "-- tryer Node, holder Electron"
run_node "$here/kill-latency.mjs" "$electron_bin" "$reps"
log "-- tryer Electron, holder Node"
run_electron "$here/kill-latency.mjs" "$node_bin" "$reps"
log "-- tryer Electron, holder Electron"
run_electron "$here/kill-latency.mjs" "$electron_bin" "$reps"

log "== done"
