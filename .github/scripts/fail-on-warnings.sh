#!/usr/bin/env bash
set -euo pipefail

pattern='(^|: )WARNING:|▲ |\(!\) |\[WARN\]|\(node:[0-9]+\) [A-Za-z]*Warning:'
accepted='conflicting export condition for "\.(/docs|/markdown|/site-locale)?"'

log=$(mktemp)
"$@" 2>&1 | tee "$log"

if grep -E -- "$pattern" "$log" | grep -vE -- "$accepted"; then
  echo "::error::'$*' reported warnings"
  exit 1
fi
