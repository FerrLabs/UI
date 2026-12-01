import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseTrustedIcon } from './icon-markup';

describe('parseTrustedIcon', () => {
  const svg = { tagName: 'svg' } as Element;
  const parse = vi.fn(() => ({ body: { firstElementChild: svg } }));
  const parser = { parseFromString: parse };

  beforeEach(() => parse.mockClear());

  it('returns the parsed svg for trusted markup', () => {
    expect(parseTrustedIcon('<svg><path d="M0 0"/></svg>', parser)).toBe(svg);
    expect(parse).toHaveBeenCalledWith('<svg><path d="M0 0"/></svg>', 'text/html');
  });

  it.each([
    ['undefined', undefined],
    ['empty', ''],
    ['plain text', 'x'],
    ['script element', '<svg><script>alert(1)</script></svg>'],
    ['event handler', '<svg onload="alert(1)"><path d="M0 0"/></svg>'],
    ['foreignObject', '<svg><foreignObject><div></div></foreignObject></svg>'],
    ['trailing html', '<svg><path d="M0 0"/></svg><b>x</b>'],
  ])('drops %s without parsing it', (_name, markup) => {
    expect(parseTrustedIcon(markup, parser)).toBeNull();
    expect(parse).not.toHaveBeenCalled();
  });
});
