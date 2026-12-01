import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseTrustedIcon } from './icon-markup';

describe('parseTrustedIcon', () => {
  const svg = { tagName: 'svg' } as Element;
  const parse = vi.fn(() => svg);

  beforeEach(() => parse.mockClear());

  it('returns the parsed svg for trusted markup', () => {
    expect(parseTrustedIcon('<svg><path d="M0 0"/></svg>', parse)).toBe(svg);
    expect(parse).toHaveBeenCalledWith('<svg><path d="M0 0"/></svg>');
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
    expect(parseTrustedIcon(markup, parse)).toBeNull();
    expect(parse).not.toHaveBeenCalled();
  });
});
