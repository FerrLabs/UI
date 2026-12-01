const ELEMENTS: ReadonlySet<string> = new Set([
  'svg',
  'g',
  'defs',
  'title',
  'desc',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
]);

const ATTRIBUTES: ReadonlySet<string> = new Set([
  'aria-hidden',
  'class',
  'clip-rule',
  'cx',
  'cy',
  'd',
  'fill',
  'fill-opacity',
  'fill-rule',
  'focusable',
  'height',
  'opacity',
  'pathLength',
  'points',
  'r',
  'role',
  'rx',
  'ry',
  'stroke',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-opacity',
  'stroke-width',
  'transform',
  'viewBox',
  'width',
  'x',
  'x1',
  'x2',
  'xmlns',
  'y',
  'y1',
  'y2',
]);

const TAG = /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:[\t\n\f\r ][^<>]*)?)\/?>/g;
const ATTRIBUTE =
  /(?<![-a-zA-Z0-9_:.])([a-zA-Z_:][-a-zA-Z0-9_:.]*)[\t\n\f\r ]*=[\t\n\f\r ]*"([^"<>]*)"/g;
const BLANK = /^[\t\n\f\r ]*$/;
const NON_HTML_WHITESPACE = /[^\S\t\n\f\r ]/;

function attributesAreSafe(raw: string): boolean {
  let rest = raw;
  for (const [match, name] of raw.matchAll(ATTRIBUTE)) {
    if (!ATTRIBUTES.has(name)) return false;
    rest = rest.replace(match, ' ');
  }
  return rest.replaceAll('/', ' ').trim() === '';
}

export function isTrustedIconMarkup(markup: string | undefined): markup is string {
  if (!markup) return false;
  if (NON_HTML_WHITESPACE.test(markup)) return false;
  const value = markup.trim();
  if (!value.startsWith('<svg') || !value.endsWith('</svg>')) return false;
  if (value.includes('<!') || value.includes('<?')) return false;

  let cursor = 0;
  for (const match of value.matchAll(TAG)) {
    const [tag, name, attributes] = match;
    if (value.slice(cursor, match.index).includes('<')) return false;
    if (!ELEMENTS.has(name)) return false;
    const closing = tag.startsWith('</');
    if (closing && !BLANK.test(attributes ?? '')) return false;
    if (!closing && !attributesAreSafe(attributes ?? '')) return false;
    cursor = match.index + tag.length;
  }

  return !value.slice(cursor).includes('<');
}

export interface IconMarkupParser {
  parseFromString(
    markup: string,
    type: 'text/html',
  ): { body: { firstElementChild: Element | null } };
}

export function parseTrustedIcon(
  markup: string | undefined,
  parser: IconMarkupParser,
): Element | null {
  if (!isTrustedIconMarkup(markup)) return null;
  return parser.parseFromString(markup, 'text/html').body.firstElementChild;
}
