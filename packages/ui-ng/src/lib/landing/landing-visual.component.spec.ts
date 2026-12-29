import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { renderFixture } from '../testing/dom-harness';
import css from './landing-visual.component.css?raw';
import { LandingVisualComponent } from './landing-visual.component';
import template from './landing-visual.component.html?raw';
import type { LandingVisual } from './landing.model';

const SHOT: LandingVisual = {
  kind: 'shot',
  name: 'board',
  alt: 'The berth board',
  wide: { width: 920, height: 650 },
  narrow: { width: 390, height: 280 },
};

@Component({
  selector: 'flr-landing-visual-host',
  imports: [LandingVisualComponent],
  template: `<flr-landing-visual [visual]="visual()" [sizes]="sizes" [priority]="priority()" />`,
})
class VisualHost {
  readonly visual = signal<LandingVisual>(SHOT);
  readonly priority = signal(false);
  readonly sizes = '(max-width: 900px) calc(100vw - 40px), 760px';
}

async function render(visual: LandingVisual, priority = false) {
  const fixture = await renderFixture(VisualHost, {
    './landing-visual.component.html': template,
  });
  fixture.componentInstance.visual.set(visual);
  fixture.componentInstance.priority.set(priority);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const rule = (selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  return start < 0 ? '' : css.slice(start, css.indexOf('}', start));
};

describe('LandingVisualComponent shot', () => {
  it('renders one picture per theme, light first', async () => {
    const root = await render(SHOT);
    const pictures = Array.from(root.querySelectorAll('picture'));
    expect(pictures.map((p) => p.classList.contains('flr-landing-visual__themed--dark'))).toEqual([
      false,
      true,
    ]);
  });

  it('builds the wide image at 1x and 2x from the shot name, theme and width', async () => {
    const root = await render(SHOT);
    const [light, dark] = Array.from(root.querySelectorAll('img'));
    expect(light.getAttribute('src')).toBe('/screenshots/board-wide-light-920.webp');
    expect(light.getAttribute('srcset')).toBe(
      '/screenshots/board-wide-light-920.webp 920w, /screenshots/board-wide-light-1840.webp 1840w',
    );
    expect(dark.getAttribute('src')).toBe('/screenshots/board-wide-dark-920.webp');
    expect(dark.getAttribute('srcset')).toBe(
      '/screenshots/board-wide-dark-920.webp 920w, /screenshots/board-wide-dark-1840.webp 1840w',
    );
  });

  it('serves the narrow image at 2x under 640px', async () => {
    const root = await render(SHOT);
    const [light, dark] = Array.from(root.querySelectorAll('source'));
    expect(light.getAttribute('media')).toBe('(max-width: 640px)');
    expect(light.getAttribute('srcset')).toBe('/screenshots/board-narrow-light-780.webp');
    expect(dark.getAttribute('srcset')).toBe('/screenshots/board-narrow-dark-780.webp');
  });

  it('reserves the space of both layouts, so nothing shifts when the image arrives', async () => {
    const root = await render(SHOT);
    for (const image of Array.from(root.querySelectorAll('img'))) {
      expect([image.getAttribute('width'), image.getAttribute('height')]).toEqual(['920', '650']);
    }
    for (const source of Array.from(root.querySelectorAll('source'))) {
      expect([source.getAttribute('width'), source.getAttribute('height')]).toEqual(['390', '280']);
    }
  });

  it('passes the sizes and the alternative text to both themes', async () => {
    const root = await render(SHOT);
    for (const image of Array.from(root.querySelectorAll('img'))) {
      expect(image.getAttribute('sizes')).toBe('(max-width: 900px) calc(100vw - 40px), 760px');
      expect(image.getAttribute('alt')).toBe('The berth board');
    }
  });

  it('loads lazily and without a priority by default', async () => {
    const root = await render(SHOT);
    for (const image of Array.from(root.querySelectorAll('img'))) {
      expect(image.getAttribute('loading')).toBe('lazy');
      expect(image.hasAttribute('fetchpriority')).toBe(false);
    }
  });

  it('with priority, loads the light image eagerly and keeps the dark one lazy', async () => {
    const root = await render(SHOT, true);
    const [light, dark] = Array.from(root.querySelectorAll('img'));
    expect(light.getAttribute('loading')).toBe('eager');
    expect(dark.getAttribute('loading')).toBe('lazy');
    expect(light.getAttribute('fetchpriority')).toBe('high');
    expect(dark.getAttribute('fetchpriority')).toBe('high');
  });

  it('hides the dark picture until the dark theme, so a lazy hidden image is never fetched', () => {
    expect(rule('.flr-landing-visual__themed--dark')).toContain('display: none');
    expect(rule(":host-context(html[data-theme='dark']) .flr-landing-visual__themed")).toContain(
      'display: none',
    );
    expect(
      rule(":host-context(html[data-theme='dark']) .flr-landing-visual__themed--dark"),
    ).toContain('display: block');
  });
});

describe('LandingVisualComponent code', () => {
  const lines = ['git show --stat', '', ' apps/console/package.json | 2 +-', '', '', 'done'];

  it('renders one line element per line, blank lines and indentation included', async () => {
    const root = await render({ kind: 'code', label: 'Terminal', lines });
    const rendered = Array.from(root.querySelectorAll('.flr-landing-visual__line'));
    expect(rendered.map((line) => line.textContent)).toEqual(lines);
    expect(root.querySelector('code')?.childElementCount).toBe(lines.length);
    expect(root.querySelector('picture')).toBeNull();
  });

  it('gives a blank line the height of a line of text', () => {
    const line = rule('.flr-landing-visual__line');
    expect(line).toContain('display: block');
    expect(line).toContain('min-height: 1lh');
    expect(line).toContain('white-space: pre');
  });

  it('captions the block with its label and lets the keyboard scroll it', async () => {
    const root = await render({ kind: 'code', label: 'quaylog.toml', lines });
    expect(root.querySelector('figure > figcaption')?.textContent).toBe('quaylog.toml');
    expect(root.querySelector('pre')?.getAttribute('tabindex')).toBe('0');
  });
});
