import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { renderFixture } from '../testing/dom-harness';
import closingTemplate from './landing-closing.component.html?raw';
import faqTemplate from './landing-faq.component.html?raw';
import featureTemplate from './landing-feature.component.html?raw';
import heroTemplate from './landing-hero.component.html?raw';
import plansStyles from './landing-plans.component.css?raw';
import plansTemplate from './landing-plans.component.html?raw';
import proofTemplate from './landing-proof.component.html?raw';
import stepsStyles from './landing-steps.component.css?raw';
import stepsTemplate from './landing-steps.component.html?raw';
import visualTemplate from './landing-visual.component.html?raw';
import { LandingComponent } from './landing.component';
import landingTemplate from './landing.component.html?raw';
import type { LandingContent, LandingVisual } from './landing.model';

const TEMPLATES = {
  './landing.component.html': landingTemplate,
  './landing-hero.component.html': heroTemplate,
  './landing-proof.component.html': proofTemplate,
  './landing-feature.component.html': featureTemplate,
  './landing-steps.component.html': stepsTemplate,
  './landing-plans.component.html': plansTemplate,
  './landing-faq.component.html': faqTemplate,
  './landing-closing.component.html': closingTemplate,
  './landing-visual.component.html': visualTemplate,
};

const SHOT: LandingVisual = {
  kind: 'shot',
  name: 'board',
  alt: 'The berth board',
  wide: { width: 1440, height: 800 },
  narrow: { width: 390, height: 780 },
};

const CODE: LandingVisual = { kind: 'code', label: 'Terminal', lines: ['quaylog berth list'] };

const FULL: LandingContent = {
  hero: {
    title: 'Berth planning that follows the tide table.',
    lead: 'Plan arrivals on one board.',
    primary: { label: 'Create a harbour', href: 'https://app.example.com/signup' },
    secondary: { label: 'See how it works', href: '#features' },
    visual: SHOT,
  },
  proof: {
    label: 'Quaylog in two facts',
    facts: [
      { value: '42 harbours', label: 'Tide tables imported' },
      { value: '$0', label: 'Free for one harbour' },
    ],
  },
  features: {
    title: 'What Quaylog does',
    items: [
      {
        title: 'One board for every berth',
        body: 'Each berth is a row.',
        visual: SHOT,
        link: { label: 'Read about the board', href: 'https://docs.example.com/board' },
      },
      { title: 'Arrivals from the command line', body: 'Book from a script.', visual: CODE },
    ],
  },
  steps: {
    title: 'From sign-up to a planned week',
    items: [{ title: 'Create your harbour', body: 'Pick it from the list.' }],
    visual: CODE,
  },
  plans: {
    title: 'Plans and pricing',
    link: { label: 'Compare the plans', href: 'https://example.com/pricing' },
    items: [{ name: 'Free', price: '$0', unit: 'forever', tagline: 'One harbour.' }],
  },
  faq: {
    title: 'Common questions',
    items: [{ question: 'Where is my data hosted?', answer: 'In the European Union.' }],
  },
  closing: {
    title: 'Plan your first week today.',
    lead: 'Create a harbour and add your berths.',
    action: { label: 'Start planning', href: 'https://app.example.com/start' },
  },
};

@Component({
  selector: 'flr-landing-plain-host',
  imports: [LandingComponent],
  template: `<flr-landing [content]="content()" />`,
})
class PlainHost {
  readonly content = signal(FULL);
}

@Component({
  selector: 'flr-landing-slotted-host',
  imports: [LandingComponent],
  template: `
    <flr-landing [content]="content()">
      <p landing-hero class="probe-hero">hero slot</p>
      <p landing-proof class="probe-proof">proof slot</p>
      <p landing-steps class="probe-steps">steps slot</p>
      <p landing-closing class="probe-closing">closing slot</p>
      <p class="probe-unnamed">no slot</p>
    </flr-landing>
  `,
})
class SlottedHost {
  readonly content = signal(FULL);
}

async function render(content: LandingContent = FULL, host: typeof PlainHost = PlainHost) {
  const fixture = await renderFixture(host, TEMPLATES);
  fixture.componentInstance.content.set(content);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const sections = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('section')).map((section) =>
    section.className.split(' ').at(-1),
  );

const labelOf = (root: HTMLElement, selector: string) => {
  const id = root.querySelector(selector)?.getAttribute('aria-labelledby');
  return id ? root.querySelector(`#${id}`)?.textContent?.trim() : undefined;
};

describe('LandingComponent sections', () => {
  it('renders the skeleton in order, each section labelled by its own title', async () => {
    const root = await render();
    expect(sections(root)).toEqual([
      'flr-landing-hero',
      'flr-landing-proof',
      'flr-landing__features',
      'flr-landing-steps',
      'flr-landing-plans',
      'flr-landing-faq',
      'flr-landing-closing',
    ]);
    expect(root.querySelectorAll('h1')).toHaveLength(1);
    expect(root.querySelector('.flr-landing-proof')?.getAttribute('aria-label')).toBe(
      'Quaylog in two facts',
    );
    expect(labelOf(root, '.flr-landing__features')).toBe('What Quaylog does');
    expect(labelOf(root, '.flr-landing-steps')).toBe('From sign-up to a planned week');
    expect(labelOf(root, '.flr-landing-plans')).toBe('Plans and pricing');
    expect(labelOf(root, '.flr-landing-faq')).toBe('Common questions');
    expect(labelOf(root, '.flr-landing-closing')).toBe('Plan your first week today.');
  });

  it('leaves out steps, plans and the FAQ when they are null', async () => {
    const root = await render({ ...FULL, steps: null, plans: null, faq: null });
    expect(sections(root)).toEqual([
      'flr-landing-hero',
      'flr-landing-proof',
      'flr-landing__features',
      'flr-landing-closing',
    ]);
    expect(root.querySelector('details')).toBeNull();
    expect(root.querySelector('ol')).toBeNull();
  });

  it('keeps each optional section independent of the others', async () => {
    const root = await render({ ...FULL, steps: null, faq: null });
    expect(sections(root)).toContain('flr-landing-plans');
    expect(sections(root)).not.toContain('flr-landing-steps');
    expect(sections(root)).not.toContain('flr-landing-faq');
  });
});

describe('LandingComponent hero', () => {
  it('links the two actions and loads the hero shot first', async () => {
    const root = await render();
    const actions = Array.from(root.querySelectorAll<HTMLAnchorElement>('.flr-landing-hero a'));
    expect(actions.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Create a harbour', 'https://app.example.com/signup'],
      ['See how it works', '#features'],
    ]);
    const shot = root.querySelector('.flr-landing-hero img');
    expect(shot?.getAttribute('loading')).toBe('eager');
    expect(shot?.getAttribute('fetchpriority')).toBe('high');
  });

  it('renders no visual when the hero has none', async () => {
    const root = await render({ ...FULL, hero: { ...FULL.hero, visual: null } });
    expect(root.querySelector('.flr-landing-hero flr-landing-visual')).toBeNull();
    expect(root.querySelector('.flr-landing-hero__slot')?.childNodes).toHaveLength(0);
  });

  it('loads every shot below the hero lazily', async () => {
    const root = await render();
    const below = Array.from(root.querySelectorAll('.flr-landing__features img'));
    expect(below.length).toBeGreaterThan(0);
    for (const shot of below) {
      expect(shot.getAttribute('loading')).toBe('lazy');
      expect(shot.hasAttribute('fetchpriority')).toBe(false);
    }
  });
});

describe('LandingComponent action labels', () => {
  it('wraps the label of each action so that a long one can wrap inside its button', async () => {
    const root = await render();
    const labels = Array.from(root.querySelectorAll('a.flr-btn > .flr-landing__action-label'));
    expect(labels.map((label) => label.textContent?.trim())).toEqual([
      'Create a harbour',
      'See how it works',
      'Start planning',
    ]);
  });
});

describe('LandingComponent anchors', () => {
  it('anchors the features on "features" and the closing on "cta" by default', async () => {
    const root = await render();
    expect(root.querySelector('.flr-landing__features')?.id).toBe('features');
    expect(root.querySelector('.flr-landing-closing')?.id).toBe('cta');
    expect(root.querySelector('.flr-landing-faq')?.hasAttribute('id')).toBe(false);
  });

  it('uses the anchors of the content for the features and the FAQ', async () => {
    const root = await render({
      ...FULL,
      features: { ...FULL.features, anchor: 'products' },
      faq: FULL.faq && { ...FULL.faq, anchor: 'about' },
    });
    expect(root.querySelector('.flr-landing__features')?.id).toBe('products');
    expect(root.querySelector('#features')).toBeNull();
    expect(root.querySelector('.flr-landing-faq')?.id).toBe('about');
  });
});

describe('LandingComponent features', () => {
  it('alternates the side of the visual and links only the features that have a link', async () => {
    const root = await render();
    const features = Array.from(root.querySelectorAll('flr-landing-feature'));
    expect(features.map((f) => f.classList.contains('flr-landing-feature--flipped'))).toEqual([
      false,
      true,
    ]);
    const links = features.map((f) => f.querySelector('a'));
    expect(links[0]?.getAttribute('href')).toBe('https://docs.example.com/board');
    expect(links[0]?.textContent?.trim()).toBe('Read about the board');
    expect(links[0]?.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    expect(links[1]).toBeNull();
  });
});

describe('LandingComponent closing', () => {
  it('links the closing action', async () => {
    const root = await render();
    const action = root.querySelector('.flr-landing-closing a');
    expect(action?.getAttribute('href')).toBe('https://app.example.com/start');
    expect(action?.textContent?.trim()).toBe('Start planning');
  });

  it('renders no action when the closing has none', async () => {
    const root = await render({ ...FULL, closing: { ...FULL.closing, action: null } });
    expect(root.querySelector('.flr-landing-closing a')).toBeNull();
    expect(root.querySelector('.flr-landing-closing h2')?.textContent?.trim()).toBe(
      'Plan your first week today.',
    );
  });
});

describe('LandingComponent ids', () => {
  it('anchors the closing band on the id the site names', async () => {
    const root = await render({ ...FULL, closing: { ...FULL.closing, anchor: 'start' } });
    expect(root.querySelector('.flr-landing-closing')?.id).toBe('start');
    expect(root.querySelector('#cta')).toBeNull();
  });

  it('gives two landings on one page different title ids', async () => {
    const titleIds = (root: HTMLElement) =>
      Array.from(root.querySelectorAll('h2')).map((title) => title.id);
    const first = titleIds(await render());
    const second = titleIds(await render());
    expect(first).toHaveLength(5);
    expect(new Set([...first, ...second]).size).toBe(10);
  });

  it('hides list markers without the reset that drops list semantics in Safari', () => {
    for (const styles of [stepsStyles, plansStyles]) {
      expect(styles).toContain("list-style: '';");
      expect(styles).not.toMatch(/list-style(-type)?:\s*none/);
    }
  });
});

describe('LandingComponent repeated content', () => {
  it('renders two facts with the same value without a duplicate key warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const facts = [
      { value: '$0', label: 'Free for one harbour' },
      { value: '$0', label: 'Set-up fee' },
    ];
    const root = await render({ ...FULL, proof: { label: 'Quaylog in two facts', facts } });
    const labels = Array.from(root.querySelectorAll('.flr-landing-proof__label'));
    expect(labels.map((label) => label.textContent)).toEqual([
      'Free for one harbour',
      'Set-up fee',
    ]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('LandingComponent slots', () => {
  it('projects each named slot into its own section', async () => {
    const root = await render(FULL, SlottedHost);
    expect(root.querySelector('.flr-landing-hero__slot > .probe-hero')).not.toBeNull();
    expect(root.querySelector('.flr-landing-proof__slot > .probe-proof')).not.toBeNull();
    expect(root.querySelector('.flr-landing-closing__slot > .probe-closing')).not.toBeNull();
  });

  it('renders no facts and no label when the proof is null', async () => {
    const root = await render({ ...FULL, proof: null });
    const band = root.querySelector('.flr-landing-proof');
    expect(band?.hasAttribute('aria-label')).toBe(false);
    expect(root.querySelector('.flr-landing-proof__facts')).toBeNull();
    expect(root.querySelector('.flr-landing-proof__slot')?.childNodes).toHaveLength(0);
  });

  it('keeps the proof slot under the hero when the proof is null', async () => {
    const root = await render({ ...FULL, proof: null }, SlottedHost);
    expect(root.querySelector('.flr-landing-proof__facts')).toBeNull();
    expect(root.querySelector('.flr-landing-proof__slot > .probe-proof')).not.toBeNull();
    expect(sections(root).slice(0, 3)).toEqual([
      'flr-landing-hero',
      'flr-landing-proof',
      'flr-landing__features',
    ]);
  });

  it('keeps the steps slot out while the steps have a visual', async () => {
    const root = await render(FULL, SlottedHost);
    expect(root.querySelector('.flr-landing-steps flr-landing-visual')).not.toBeNull();
    expect(root.querySelector('.probe-steps')).toBeNull();
    expect(root.querySelector('.flr-landing-steps__slot')).toBeNull();
  });

  it('keeps the hero slot next to the hero shot', async () => {
    const root = await render(FULL, SlottedHost);
    expect(root.querySelector('.flr-landing-hero picture')).not.toBeNull();
  });

  it('groups the closing action and the closing slot in one column beside the copy', async () => {
    const root = await render(FULL, SlottedHost);
    const band = root.querySelector('.flr-landing-closing__band');
    expect(Array.from(band?.children ?? []).map((child) => child.className)).toEqual([
      'flr-landing-closing__copy',
      'flr-landing-closing__aside',
    ]);
    const aside = band?.querySelector('.flr-landing-closing__aside');
    expect(Array.from(aside?.children ?? []).map((child) => child.tagName.toLowerCase())).toEqual([
      'flr-button',
      'div',
    ]);
  });

  it('leaves the closing slot empty when nothing is projected, so the band keeps one column', async () => {
    const root = await render({ ...FULL, closing: { ...FULL.closing, action: null } });
    const aside = root.querySelector('.flr-landing-closing__aside');
    expect(aside?.children).toHaveLength(1);
    expect(aside?.querySelector('.flr-landing-closing__slot')?.childNodes).toHaveLength(0);
  });

  it('renders nothing that is projected without a slot name', async () => {
    const root = await render(FULL, SlottedHost);
    expect(root.querySelector('.probe-unnamed')).toBeNull();
  });

  it('drops the steps slot with the steps section', async () => {
    const root = await render({ ...FULL, steps: null }, SlottedHost);
    expect(root.querySelector('.probe-steps')).toBeNull();
    expect(root.querySelector('.probe-closing')).not.toBeNull();
  });

  it('renders the steps slot in place of a missing steps visual', async () => {
    const steps = FULL.steps && { ...FULL.steps, visual: null };
    const root = await render({ ...FULL, steps }, SlottedHost);
    expect(root.querySelector('.flr-landing-steps flr-landing-visual')).toBeNull();
    expect(root.querySelector('.flr-landing-steps__slot > .probe-steps')).not.toBeNull();
  });
});
