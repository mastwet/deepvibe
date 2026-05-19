#!/usr/bin/env bash
# Release smoke gate (bash wrapper). Same as: pnpm smoke:release / node scripts/smoke-release.mjs
#
# Run locally (from repo root):
#   pnpm install && pnpm smoke:release
#   # or: bash scripts/smoke-release.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
exec node "${ROOT}/scripts/smoke-release.mjs"
