import { escapeHtml } from './escape-html';

const COLOR_CLASSES: readonly string[] = [
  'fg',
  'deleted',
  'inserted',
  'number',
  'function',
  'keyword',
  'string',
  'comment',
];

interface AnsiState {
  fg: string | null;
  bold: boolean;
  dim: boolean;
}

const SGR = String.raw`\u001b\[([0-9;:]*)m`;
const CSI = String.raw`\u001b\[[0-?]*[ -/]*[@-~]`;
const OSC = String.raw`\u001b\][^\u0007\u001b\n]*(?:\u0007|\u001b\\)?`;
const LONE_ESCAPE = String.raw`\u001b[@-Z\\-_]?`;
const CONTROL_CHAR = String.raw`[\u0000-\u0008\u000b-\u001f\u007f-\u009f]`;
const ESCAPE_SEQUENCE = new RegExp([SGR, CSI, OSC, LONE_ESCAPE, CONTROL_CHAR].join('|'), 'g');

function isForegroundColor(code: number): boolean {
  return (code >= 30 && code <= 37) || (code >= 90 && code <= 97);
}

function foregroundClass(code: number): string | null {
  const index = code % 10;
  return code >= 90 && index === 0 ? 'comment' : (COLOR_CLASSES[index] ?? null);
}

function extendedColorLength(kind: number | undefined): number {
  if (kind === 5) return 2;
  if (kind === 2) return 4;
  return 0;
}

function applyCodes(state: AnsiState, params: string): AnsiState {
  const codes = params === '' ? [0] : params.split(/[;:]/).map((part) => Number(part || 0));
  const next = { ...state };
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i];
    switch (code) {
      case 0:
        next.fg = null;
        next.bold = false;
        next.dim = false;
        break;
      case 1:
        next.bold = true;
        break;
      case 2:
        next.dim = true;
        break;
      case 22:
        next.bold = false;
        next.dim = false;
        break;
      case 39:
        next.fg = null;
        break;
      case 38:
      case 48:
        i += extendedColorLength(codes[i + 1]);
        break;
      default:
        if (isForegroundColor(code)) next.fg = foregroundClass(code);
    }
  }
  return next;
}

function classesOf(state: AnsiState): string {
  const classes: string[] = [];
  if (state.fg) classes.push(`flr-ansi-${state.fg}`);
  if (state.bold) classes.push('flr-ansi-bold');
  if (state.dim) classes.push('flr-ansi-dim');
  return classes.join(' ');
}

export function ansiToHtml(text: string): string {
  let state: AnsiState = { fg: null, bold: false, dim: false };
  let out = '';
  let last = 0;
  const emit = (chunk: string): void => {
    if (!chunk) return;
    const classes = classesOf(state);
    const safe = escapeHtml(chunk);
    // nosemgrep: html-in-template-string
    out += classes ? `<span class="${classes}">${safe}</span>` : safe;
  };
  for (const match of text.matchAll(ESCAPE_SEQUENCE)) {
    const char = match[0];
    const index = match.index;
    emit(text.slice(last, index));
    last = index + char.length;
    if (match[1] !== undefined) state = applyCodes(state, match[1]);
  }
  emit(text.slice(last));
  return out;
}

export function stripAnsi(text: string): string {
  return text.replace(ESCAPE_SEQUENCE, '');
}
