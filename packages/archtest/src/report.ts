import { compareText } from './compare-text.js';
import type { Comparison } from './baseline.js';
import { FIXES, type RuleName } from './rules.js';

export function report({ fresh, stale }: Comparison): string {
  const rules = [...new Set<RuleName>(fresh.map(({ rule }) => rule))].sort(compareText);
  const groups = rules.map((rule) => {
    const lines = fresh.filter((violation) => violation.rule === rule).map(({ detail }) => detail);
    return [`${rule} (fix: ${FIXES[rule]})`, ...[...new Set(lines)].sort(compareText)].join('\n  ');
  });
  if (stale.length > 0) {
    const lines = stale.map(({ rule, key }) => `${rule}: ${key}`);
    lines.sort(compareText);
    groups.push(
      ['stale baseline entries (fixed: run with ARCHTEST_UPDATE_BASELINE=1)', ...lines].join(
        '\n  ',
      ),
    );
  }
  return ['Architecture check failed', ...groups].join('\n\n');
}
