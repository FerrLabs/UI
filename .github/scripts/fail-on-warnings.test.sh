#!/usr/bin/env bash
set -uo pipefail

gate="$(dirname "$0")/fail-on-warnings.sh"
failures=0

expect() {
  local status=$1 line=$2
  bash "$gate" printf '%s\n' "$line" >/dev/null 2>&1
  local got=$?
  if [ "$got" != "$status" ]; then
    echo "expected exit $status, got $got: $line"
    failures=$((failures + 1))
  fi
}

expect 0 'Built @ferrlabs/ui-ng'
expect 1 'WARNING: something is off'
expect 1 'packages/ui-ng build: WARNING: something is off'
expect 1 '▲  asset size limit: too big'
expect 1 'packages/ui-ng test: (node:42) ExperimentalWarning: localStorage is not available'
expect 1 '[WARN] deprecated option'
expect 1 '(!) Some chunks are larger than 500 kB'
expect 0 'WARNING: Found a conflicting export condition for "./docs". The "types" condition would be overridden'
expect 1 'WARNING: Found a conflicting export condition for "./other". The "types" condition would be overridden'
expect 0 '<s> [webpack.Progress] 9% setup compilation WarnCaseSensitiveModulesPlugin'

bash "$gate" false >/dev/null 2>&1 && { echo 'a failing command must fail'; failures=$((failures + 1)); }

exit "$((failures > 0))"
