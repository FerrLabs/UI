import { describe, expect, it } from 'vitest';
import { ansiToHtml, stripAnsi } from './ansi';

const ESC = '\u001b';

describe('ansiToHtml', () => {
  it('returns plain text escaped', () => {
    expect(ansiToHtml('a < b & "c"')).toBe('a &lt; b &amp; &quot;c&quot;');
  });

  it('maps colors to token classes and resets', () => {
    expect(ansiToHtml(`${ESC}[31mfail${ESC}[0m ok`)).toBe(
      '<span class="flr-ansi-deleted">fail</span> ok',
    );
  });

  it('combines bold, dim and color, and clears with 22 and 39', () => {
    expect(ansiToHtml(`${ESC}[1;32mA${ESC}[22;39mB`)).toBe(
      '<span class="flr-ansi-inserted flr-ansi-bold">A</span>B',
    );
    expect(ansiToHtml(`${ESC}[2mD`)).toBe('<span class="flr-ansi-dim">D</span>');
  });

  it('maps bright colors, and bright black to the muted token', () => {
    expect(ansiToHtml(`${ESC}[92mx`)).toBe('<span class="flr-ansi-inserted">x</span>');
    expect(ansiToHtml(`${ESC}[90mx`)).toBe('<span class="flr-ansi-comment">x</span>');
  });

  it('treats an empty parameter list as reset', () => {
    expect(ansiToHtml(`${ESC}[31ma${ESC}[mb`)).toBe('<span class="flr-ansi-deleted">a</span>b');
  });

  it('ignores 256 color and truecolor without leaking raw colors', () => {
    expect(ansiToHtml(`${ESC}[38;5;196mx${ESC}[38;2;1;2;3my`)).toBe('xy');
    expect(ansiToHtml(`${ESC}[48;5;1;31mx`)).toBe('<span class="flr-ansi-deleted">x</span>');
  });

  it('strips cursor, erase and OSC sequences', () => {
    expect(
      ansiToHtml(`a${ESC}[2Kb${ESC}[10;5Hc${ESC}]0;title\u0007d${ESC}]8;;http://x${ESC}\\e`),
    ).toBe('abcde');
  });

  it('strips other control characters but keeps newlines and tabs', () => {
    expect(ansiToHtml('a\u0000b\rc\td\ne')).toBe('abc\td\ne');
  });

  it('survives truncated and malformed sequences', () => {
    expect(ansiToHtml(`x${ESC}`)).toBe('x');
    expect(ansiToHtml(`x${ESC}[31`)).not.toContain(ESC);
    expect(ansiToHtml(`${ESC}[999999999999999999999mx`)).toBe('x');
    expect(ansiToHtml(`${ESC}[;;;mx`)).toBe('x');
  });

  it('never lets hostile text produce markup', () => {
    const hostile = `${ESC}[31m<img src=x onerror=alert(1)>${ESC}[0m"><script>`;
    const out = ansiToHtml(hostile);
    expect(out).not.toContain('<img');
    expect(out).not.toContain('<script');
    expect(out.replace(/<\/?span[^>]*>/g, '')).toBe(
      '&lt;img src=x onerror=alert(1)&gt;&quot;&gt;&lt;script&gt;',
    );
  });

  it('does not let sequences inject class names', () => {
    expect(ansiToHtml(`${ESC}[31"onclick="x]mhi`)).not.toContain('onclick=');
  });
});

describe('stripAnsi', () => {
  it('removes every escape sequence', () => {
    expect(stripAnsi(`${ESC}[1;31mred${ESC}[0m\nplain${ESC}[2K`)).toBe('red\nplain');
  });
});
