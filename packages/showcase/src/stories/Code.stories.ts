import { CodeComponent } from '@ferrlabs/ui-ng/markdown';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';

const RUST = `use std::collections::HashMap;

pub fn tally<'a>(words: &[&'a str]) -> HashMap<&'a str, usize> {
    let mut counts = HashMap::new();
    for word in words {
        *counts.entry(*word).or_insert(0) += 1;
    }
    counts
}`;

const meta: Meta<CodeComponent> = {
  title: 'Content/Code',
  component: CodeComponent,
  decorators: [moduleMetadata({ imports: [CodeComponent] })],
  render: (args) => ({
    props: args,
    template: `<flr-code [code]="code" [language]="language" [format]="format" [variant]="variant" [maxLines]="maxLines" [wrap]="wrap" [wrapToggle]="wrapToggle" [lineNumbers]="lineNumbers" [maxHeight]="maxHeight" [labels]="labels" />`,
  }),
  args: {
    code: RUST,
    language: 'rust',
    format: 'text',
    variant: 'code',
    maxLines: undefined,
    wrap: false,
    wrapToggle: false,
    lineNumbers: false,
    maxHeight: undefined,
    labels: {},
  },
  argTypes: {
    language: {
      control: 'select',
      options: ['rust', 'typescript', 'json', 'bash', 'diff', 'yaml', 'sql', 'unknown'],
    },
  },
};

export default meta;
type Story = StoryObj<CodeComponent>;

export const Rust: Story = {};

export const Json: Story = {
  args: {
    language: 'json',
    code: JSON.stringify(
      { run: 'r_8f2c', status: 'failed', retries: 2, tags: ['audit', null] },
      null,
      2,
    ),
  },
};

export const Diff: Story = {
  args: {
    language: 'diff',
    code: `--- a/src/runner.rs
+++ b/src/runner.rs
@@ -12,7 +12,7 @@ fn run() {
-    let timeout = 30;
+    let timeout = 120;
     execute(timeout);
 }`,
  },
};

export const UnknownLanguage: Story = {
  args: { language: 'klingon', code: '<script>alert(1)</script> & "quotes"' },
};

export const NoLanguage: Story = { args: { language: undefined, code: 'plain text, no grammar' } };

export const LongLine: Story = {
  args: {
    language: 'bash',
    code: `curl -X POST https://api.example.com/v1/runs -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"agent":"auditor","repo":"FerrLabs/UI","ref":"refs/heads/main","timeout_seconds":600}'`,
  },
  decorators: [
    (story) => ({ ...story(), template: `<div style="max-width:420px">${story().template}</div>` }),
  ],
};

const ESC = '\u001b';
const bigOutput = (n: number) =>
  Array.from({ length: n }, (_, i) => `line ${i + 1}: processed item ${i + 1}`).join('\n');

export const Collapsed: Story = {
  args: { language: undefined, variant: 'output', code: bigOutput(3000), maxLines: 12 },
};

export const CollapsedWithLineNumbers: Story = {
  args: { language: undefined, code: bigOutput(200), maxLines: 8, lineNumbers: true },
};

export const FiveDigitLineNumbers: Story = {
  args: { language: undefined, code: bigOutput(12000), lineNumbers: true, maxHeight: '240px' },
};

export const Wrapped: Story = { args: { ...LongLine.args, wrap: true, wrapToggle: true } };

export const WrapToggle: Story = { args: { ...LongLine.args, wrapToggle: true } };

export const Ansi: Story = {
  args: {
    format: 'ansi',
    variant: 'output',
    language: undefined,
    code: [
      `${ESC}[1mRunning 4 tests${ESC}[0m`,
      `${ESC}[32mok${ESC}[0m   parser`,
      `${ESC}[31mFAIL${ESC}[0m render ${ESC}[2m(0.3s)${ESC}[0m`,
      `${ESC}[33mwarn${ESC}[0m slow ${ESC}[36mcache${ESC}[0m ${ESC}[34mhit${ESC}[0m ${ESC}[35m!${ESC}[0m`,
      `${ESC}[2K<img src=x onerror=alert(1)>`,
    ].join('\n'),
  },
};

export const Output: Story = {
  args: { variant: 'output', language: undefined, code: 'exit status 0\n3 files changed' },
};

export const Empty: Story = { args: { code: '', language: undefined } };

export const VeryLongLine: Story = {
  args: { language: undefined, code: 'x'.repeat(4000), wrapToggle: true },
};

export const FiveThousandLines: Story = {
  args: { language: undefined, code: bigOutput(5000), maxLines: 20, lineNumbers: true },
};

export const German: Story = {
  args: {
    ...Collapsed.args,
    wrapToggle: true,
    labels: {
      copy: 'Kopieren',
      copied: 'Kopiert',
      copyCode: 'Code kopieren',
      copyOutput: 'Ausgabe kopieren',
      copyFailed: 'Kopieren fehlgeschlagen',
      empty: 'Keine Ausgabe',
      copiedToClipboard: 'In die Zwischenablage kopiert',
      output: 'Ausgabe',
      wrap: 'Umbrechen',
      outputRegion: 'Werkzeugausgabe',
      codeRegion: (language: string) => `${language}-Code`,
      showMore: (count: number) => `${count} weitere Zeilen anzeigen`,
      showFewer: 'Weniger Zeilen anzeigen',
    },
  },
};
