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

const ESCAPE_SEQUENCE =
  // eslint-disable-next-line no-control-regex
  /\u001b\[([0-9;:]*)m|\u001b\[[0-?]*[ -/]*[@-~]|\u001b\][^\u0007\u001b\n]*(?:\u0007|\u001b\\)?|\u001b[@-Z\\-_]?|[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;

function applyCodes(state: AnsiState, params: string): AnsiState {
  const codes = params === '' ? [0] : params.split(/[;:]/).map((part) => Number(part || 0));
  const next = { ...state };
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i];
    if (code === 0) {
      next.fg = null;
      next.bold = false;
      next.dim = false;
    } else if (code === 1) next.bold = true;
    else if (code === 2) next.dim = true;
    else if (code === 22) {
      next.bold = false;
      next.dim = false;
    } else if (code === 39) next.fg = null;
    else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) {
      const index = code % 10;
      next.fg = code >= 90 && index === 0 ? 'comment' : (COLOR_CLASSES[index] ?? null);
    } else if (code === 38 || code === 48) {
      const kind = codes[i + 1];
      i += kind === 5 ? 2 : kind === 2 ? 4 : 0;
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
