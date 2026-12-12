#!/usr/bin/env bash
# viewsesh bootstrap script (POSIX: macOS and Linux).
# Checks Node.js against .node-version (RFC-0008 REQ-BLD-071), then installs
# dependencies with `npm ci` and runs `npm run smoke` (REQ-BLD-072).
# Compatible with bash 3.2+ (macOS /bin/bash).

set -euo pipefail

NODE_DOWNLOAD_URL="https://nodejs.org/en/download"

timestamp_utc() {
  if command -v date >/dev/null 2>&1; then
    date -u '+%Y-%m-%dT%H:%M:%SZ'
  else
    printf '0000-00-00T00:00:00Z'
  fi
}

log_info() {
  printf '%s [INFO] [bootstrap] %s\n' "$(timestamp_utc)" "$1"
}

log_error() {
  printf '%s [ERROR] [bootstrap] %s\n' "$(timestamp_utc)" "$1" >&2
}

print_usage() {
  cat <<EOF
Usage: scripts/bootstrap.sh [--help]

Bootstraps a local viewsesh development checkout:
  1. Verifies that the installed Node.js release matches .node-version.
  2. Runs \`npm ci\` in the repository root.
  3. Runs \`npm run smoke\` in the repository root.

Official Node.js downloads: ${NODE_DOWNLOAD_URL}

Options:
  -h, --help  Show this help message and exit 0.

Exit codes:
  0  Toolchain matched, dependencies installed, and smoke test passed.
  1  Toolchain check, dependency install, or smoke test failed.
  2  Invalid command-line argument.
EOF
}

strip_ws() {
  local val="$1"
  val="${val//$'\r'/}"
  val="${val#"${val%%[![:space:]]*}"}"
  val="${val%"${val##*[![:space:]]}"}"
  printf '%s' "${val}"
}

if [ "$#" -gt 0 ]; then
  if [ "$#" -eq 1 ] && { [ "$1" = "--help" ] || [ "$1" = "-h" ]; }; then
    print_usage
    exit 0
  fi
  log_error "Unknown argument: $*. Action: run scripts/bootstrap.sh --help for usage."
  exit 2
fi

script_path="${BASH_SOURCE[0]}"
case "${script_path}" in
  */*) script_dir="${script_path%/*}" ;;
  *) script_dir="." ;;
esac
if [ -z "${script_dir}" ]; then
  script_dir="/"
fi
repo_root="$(cd "${script_dir}/.." && pwd)"
node_version_file="${repo_root}/.node-version"

if [ ! -f "${node_version_file}" ]; then
  log_error "Required file .node-version not found at ${node_version_file}. Action: run scripts/bootstrap.sh from a complete viewsesh repository checkout."
  exit 1
fi

required_raw=""
if ! IFS= read -r required_raw < "${node_version_file}"; then
  if [ -z "${required_raw}" ]; then
    log_error "File .node-version at ${node_version_file} is empty. Action: restore .node-version from the repository and re-run scripts/bootstrap.sh."
    exit 1
  fi
fi

required_node="$(strip_ws "${required_raw}")"
if [[ ! "${required_node}" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  log_error "Invalid .node-version value '${required_node}' in ${node_version_file} (expected exact release X.Y.Z). Action: restore .node-version to a valid Node.js release and re-run scripts/bootstrap.sh."
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  log_error "Node.js is not installed or not on PATH. Required (.node-version): ${required_node}; observed: not installed. Action: install Node.js ${required_node} from the official Node.js download page (${NODE_DOWNLOAD_URL}) and re-run scripts/bootstrap.sh."
  exit 1
fi

node_exit=0
node_version_raw="$(node --version 2>&1)" || node_exit=$?
if [ "${node_exit}" -ne 0 ]; then
  log_error "Failed to determine installed Node.js version (node --version exited ${node_exit}). Required (.node-version): ${required_node}. Action: install Node.js ${required_node} from the official Node.js download page (${NODE_DOWNLOAD_URL}) and re-run scripts/bootstrap.sh."
  exit 1
fi

observed_node="$(strip_ws "${node_version_raw}")"
observed_node="${observed_node#v}"

if [ "${observed_node}" != "${required_node}" ]; then
  log_error "Node.js version mismatch. Required (.node-version): ${required_node}; observed: ${observed_node}. Action: install Node.js ${required_node} from the official Node.js download page (${NODE_DOWNLOAD_URL}) and re-run scripts/bootstrap.sh."
  exit 1
fi

log_info "Node.js ${observed_node} matches .node-version (${required_node})."

if ! command -v npm >/dev/null 2>&1; then
  log_error "npm is not installed or not on PATH. Required for installing dependencies with Node.js ${required_node}. Action: install Node.js ${required_node} (which bundles npm) from the official Node.js download page (${NODE_DOWNLOAD_URL}) and re-run scripts/bootstrap.sh."
  exit 1
fi

cd "${repo_root}"

log_info "Installing dependencies with npm ci..."
npm_status=0
npm ci || npm_status=$?
if [ "${npm_status}" -ne 0 ]; then
  log_error "npm ci failed with exit code ${npm_status}. Action: inspect the npm output above, verify package-lock.json and network access, and re-run scripts/bootstrap.sh."
  exit "${npm_status}"
fi

log_info "Running smoke test (npm run smoke)..."
smoke_status=0
npm run smoke || smoke_status=$?
if [ "${smoke_status}" -ne 0 ]; then
  log_error "Smoke test (npm run smoke) failed with exit code ${smoke_status}. Action: inspect the failing test output above, fix the failure, and re-run scripts/bootstrap.sh."
  exit "${smoke_status}"
fi

log_info "Bootstrap complete."
