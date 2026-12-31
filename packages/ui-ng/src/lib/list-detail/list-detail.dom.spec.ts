import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fire, renderBrowserFixture } from '../testing/dom-harness';
import paneTemplate from '../splitter/splitter-pane.component.html?raw';
import splitterTemplate from '../splitter/splitter.component.html?raw';
import { ListDetailComponent } from './list-detail.component';
import template from './list-detail.component.html?raw';
import {
  ListDetailHeaderDirective,
  ListDetailPanelDirective,
  ListDetailPlaceholderDirective,
} from './list-detail-slots';

vi.hoisted(() => {
  Object.assign(Element.prototype, { getAnimations: () => [] });
});

const ITEMS = ['alpha', 'beta', 'gamma'];

@Component({
  selector: 'flr-list-detail-host',
  imports: [
    ListDetailComponent,
    ListDetailHeaderDirective,
    ListDetailPanelDirective,
    ListDetailPlaceholderDirective,
  ],
  template: `
    <input class="outside" />
    <flr-list-detail
      storageKey="spec"
      detailLabel="Item details"
      [open]="selected() !== null"
      [(expanded)]="expanded"
      (closed)="close()"
    >
      <input class="filter" />
      @for (item of items; track item) {
        <button
          class="row"
          [attr.aria-current]="item === selected() ? 'true' : null"
          (click)="selected.set(item)"
        >
          {{ item }}
        </button>
      }
      <ng-template flrListDetailHeader>
        <span class="head">{{ selected() }}</span>
      </ng-template>
      <ng-template flrListDetailPanel>
        <p class="body">Details of {{ selected() }}</p>
      </ng-template>
      @if (withPlaceholder()) {
        <ng-template flrListDetailPlaceholder>
          <p class="stats">3 items</p>
        </ng-template>
      }
    </flr-list-detail>
  `,
})
class Host {
  readonly items = ITEMS;
  readonly selected = signal<string | null>(null);
  readonly expanded = signal(false);
  readonly withPlaceholder = signal(false);
  closeRequests = 0;
  autoClose = true;

  close(): void {
    this.closeRequests += 1;
    if (this.autoClose) this.selected.set(null);
  }
}

let observedWidth = 1000;

class MeasuredResizeObserver {
  constructor(private readonly notify: (entries: object[]) => void) {}
  observe(): void {
    this.notify([{ contentRect: { width: observedWidth, height: 600 } }]);
  }
  disconnect(): void {}
}

async function render(setup: (host: Host) => void = () => undefined, animated = false) {
  const fixture = await renderBrowserFixture(
    Host,
    {
      './list-detail.component.html': template,
      './splitter.component.html': splitterTemplate,
      './splitter-pane.component.html': paneTemplate,
    },
    animated,
  );
  const host = fixture.componentInstance;
  const root = fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  setup(host);
  await settle();
  const one = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector);
  return {
    host,
    root,
    settle,
    one,
    rows: () => [...root.querySelectorAll<HTMLButtonElement>('.row')],
    panes: () => [...root.querySelectorAll<HTMLElement>('flr-splitter-pane')],
    panel: () => one('.flr-list-detail__panel:not(.flr-list-detail__panel--leaving)'),
    listHidden: () =>
      one('.flr-list-detail__list')?.classList.contains('flr-list-detail__list--hidden'),
    action: (name: string) => one<HTMLButtonElement>(`button[aria-label="${name}"]`),
    escape: (target: Element) => fire(target, 'keydown', { key: 'Escape' }),
    select: async (item: string | null) => {
      host.selected.set(item);
      await settle();
    },
  };
}

beforeEach(() => {
  observedWidth = 1000;
  localStorage.clear();
  vi.stubGlobal('ResizeObserver', MeasuredResizeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('list detail without a selection', () => {
  it('renders the list alone, with no second pane, handle or placeholder', async () => {
    const { panes, panel, root } = await render();
    expect(panes()).toHaveLength(1);
    expect(panel()).toBeNull();
    expect(root.querySelector('.flr-pane__range')).toBeNull();
    expect(root.querySelector('.flr-list-detail__placeholder')).toBeNull();
  });

  it('shows the placeholder slot beside the list when one is given', async () => {
    const { panes, panel, one } = await render((host) => host.withPlaceholder.set(true));
    expect(panes()).toHaveLength(2);
    expect(panel()).toBeNull();
    expect(one('.stats')?.textContent).toBe('3 items');
  });

  it('swaps the placeholder for the panel and brings it back after closing', async () => {
    const { one, select, panel, panes } = await render((host) => host.withPlaceholder.set(true));
    await select('alpha');
    expect(one('.stats')).toBeNull();
    expect(panel()).not.toBeNull();
    await select(null);
    expect(panel()).toBeNull();
    expect(one('.stats')).not.toBeNull();
    expect(panes()).toHaveLength(2);
  });

  it('leaves the placeholder out on a narrow container', async () => {
    observedWidth = 500;
    const { panes, one } = await render((host) => host.withPlaceholder.set(true));
    expect(panes()).toHaveLength(1);
    expect(one('.stats')).toBeNull();
  });
});

describe('list detail panel', () => {
  it('opens a labelled region with the header and panel slots', async () => {
    const { select, panel, panes, one, listHidden } = await render();
    await select('alpha');
    expect(panes()).toHaveLength(2);
    expect(panel()?.getAttribute('aria-label')).toBe('Item details');
    expect(one('.head')?.textContent).toBe('alpha');
    expect(one('.body')?.textContent).toBe('Details of alpha');
    expect(listHidden()).toBe(false);
  });

  it('keeps the same panel element when the selection moves to another item', async () => {
    const { select, panel, one } = await render();
    await select('alpha');
    const first = panel();
    await select('beta');
    expect(panel()).toBe(first);
    expect(first?.classList.contains('flr-list-detail__panel--leaving')).toBe(false);
    expect(one('.body')?.textContent).toBe('Details of beta');
  });

  it('asks the consumer to close and leaves the selection to it', async () => {
    const { host, select, action, settle, panel } = await render((h) => (h.autoClose = false));
    await select('alpha');
    action('Close')?.click();
    await settle();
    expect(host.closeRequests).toBe(1);
    expect(panel()).not.toBeNull();
  });

  it('removes the panel and the second pane once the selection clears', async () => {
    const { select, action, settle, panes, root } = await render();
    await select('alpha');
    action('Close')?.click();
    await settle();
    expect(panes()).toHaveLength(1);
    expect(root.querySelector('.flr-list-detail__panel')).toBeNull();
  });

  it('returns focus to the selected row when closed from the panel', async () => {
    const { select, action, settle, rows } = await render();
    rows()[0].focus();
    await select('beta');
    action('Close')?.focus();
    action('Close')?.click();
    await settle();
    expect(document.activeElement).toBe(rows()[1]);
  });

  it('leaves focus alone when the selection clears while the user is elsewhere', async () => {
    const { select, one, rows } = await render();
    rows()[0].click();
    await select('alpha');
    const outside = one<HTMLInputElement>('.outside');
    outside?.focus();
    await select(null);
    expect(document.activeElement).toBe(outside);
  });

  it('restores the resized list width when the panel reopens', async () => {
    const { select, root, settle } = await render();
    await select('alpha');
    const range = root.querySelector<HTMLInputElement>('.flr-pane__range');
    range!.value = '30';
    fire(range!, 'input');
    await settle();
    const list = () => root.querySelector<HTMLElement>('.flr-list-detail__list')?.style.flex;
    expect(list()).toBe('0 0 300px');
    await select(null);
    expect(list()).toBe('0 0 1000px');
    await select('gamma');
    expect(list()).toBe('0 0 300px');
    expect(JSON.parse(localStorage.getItem('flr-splitter:spec') ?? '{}').ratios).toHaveLength(2);
  });
});

describe('list detail expand', () => {
  it('hides the list and flips the toggle to restore', async () => {
    const { host, select, action, settle, listHidden, root } = await render();
    await select('alpha');
    const toggle = action('Expand');
    expect(toggle?.getAttribute('aria-pressed')).toBe('false');
    toggle?.click();
    await settle();
    expect(host.expanded()).toBe(true);
    expect(listHidden()).toBe(true);
    expect(root.querySelector('.flr-pane__range')).toBeNull();
    expect(action('Restore')).toBe(toggle);
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');
    toggle?.click();
    await settle();
    expect(listHidden()).toBe(false);
  });

  it('restores on the first Escape and closes on the second', async () => {
    const { host, select, settle, escape, panel, listHidden } = await render();
    await select('alpha');
    host.expanded.set(true);
    await settle();
    const first = escape(panel()!);
    await settle();
    expect(first.defaultPrevented).toBe(true);
    expect(host.expanded()).toBe(false);
    expect(host.selected()).toBe('alpha');
    expect(listHidden()).toBe(false);
    escape(panel()!);
    await settle();
    expect(host.selected()).toBeNull();
  });

  it('starts the next selection unexpanded after closing an expanded panel', async () => {
    const { host, select, settle, listHidden } = await render();
    await select('alpha');
    host.expanded.set(true);
    await settle();
    await select(null);
    expect(host.expanded()).toBe(false);
    await select('beta');
    expect(listHidden()).toBe(false);
  });
});

describe('list detail expand motion', () => {
  const LIST_WIDTH = 400;
  let flight: number | null = null;
  let started: { target: Element; keyframes: Keyframe[]; cancel: ReturnType<typeof vi.fn> }[] = [];

  beforeEach(() => {
    flight = null;
    started = [];
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const beside = this.classList.contains('flr-list-detail__aside')
        ? this.parentElement?.querySelector(
            '.flr-list-detail__list:not(.flr-list-detail__list--hidden)',
          )
        : null;
      const left = flight ?? (beside ? LIST_WIDTH : 0);
      return new DOMRect(left, 0, 1000 - left, 600);
    });
    Object.assign(Element.prototype, {
      animate(this: Element, keyframes: Keyframe[]) {
        const cancel = vi.fn(() => {
          flight = null;
        });
        started.push({ target: this, keyframes, cancel });
        return { cancel };
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, 'animate');
  });

  const moved = () => started.map(({ target, keyframes }) => [target.classList[0], keyframes[0]]);

  it('slides the panel over the held list on expand and back off it on restore', async () => {
    const { select, action, settle } = await render();
    await select('alpha');
    expect(started).toEqual([]);
    action('Expand')?.click();
    await settle();
    expect(moved()).toEqual([
      ['flr-list-detail__list', expect.objectContaining({ display: 'flex', width: '400px' })],
      ['flr-list-detail__aside', { transform: 'translateX(400px)', zIndex: 2 }],
    ]);
    started = [];
    action('Restore')?.click();
    await settle();
    expect(moved()).toEqual([
      ['flr-list-detail__aside', { transform: 'translateX(-400px)', zIndex: 2 }],
    ]);
  });

  it('picks up from where the panel is when toggled again mid flight', async () => {
    const { select, action, settle, panel } = await render();
    await select('alpha');
    action('Expand')?.click();
    await settle();
    const running = started;
    started = [];
    flight = 150;
    panel()?.focus();
    fire(panel()!, 'keydown', { key: 'Escape' });
    await settle();
    expect(running.map(({ cancel }) => cancel.mock.calls.length)).toEqual([1, 1]);
    expect(moved()).toEqual([
      ['flr-list-detail__aside', { transform: 'translateX(-250px)', zIndex: 2 }],
    ]);
  });

  it('fades instead of sliding under reduced motion', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    const { select, action, settle } = await render();
    await select('alpha');
    action('Expand')?.click();
    await settle();
    expect(started.map(({ keyframes }) => keyframes)).toEqual([
      [{ opacity: 0 }, { opacity: 1 }],
      [{ opacity: 0 }, { opacity: 1 }],
    ]);
  });

  it('fades the list back in when an expanded panel closes', async () => {
    const { host, select, settle, listHidden } = await render();
    await select('alpha');
    host.expanded.set(true);
    await settle();
    started = [];
    await select(null);
    expect(listHidden()).toBe(false);
    expect(moved()).toEqual([['flr-list-detail__list', { opacity: 0 }]]);
  });

  it('stays out of the way on a narrow container', async () => {
    observedWidth = 500;
    const { select } = await render();
    await select('alpha');
    await select(null);
    expect(started).toEqual([]);
  });
});

describe('list detail Escape ownership', () => {
  it('closes from the page body, where keyboard list navigation leaves focus', async () => {
    const { host, select, settle, escape } = await render();
    await select('alpha');
    escape(document.body);
    await settle();
    expect(host.closeRequests).toBe(1);
  });

  it.each(['.outside', '.filter'])('ignores Escape typed in %s', async (selector) => {
    const { host, select, settle, escape, one } = await render();
    await select('alpha');
    const event = escape(one(selector)!);
    await settle();
    expect(host.closeRequests).toBe(0);
    expect(event.defaultPrevented).toBe(false);
  });

  it('ignores an Escape another handler already consumed', async () => {
    const { host, select, settle, panel } = await render();
    await select('alpha');
    panel()!.addEventListener('keydown', (event) => event.preventDefault());
    fire(panel()!, 'keydown', { key: 'Escape' });
    await settle();
    expect(host.closeRequests).toBe(0);
  });

  it('does nothing without a selection', async () => {
    const { host, settle, escape } = await render();
    const event = escape(document.body);
    await settle();
    expect(host.closeRequests).toBe(0);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('list detail on a narrow container', () => {
  beforeEach(() => {
    observedWidth = 500;
  });

  it('shows the detail alone with a back button instead of expand and close', async () => {
    const { select, listHidden, action, one } = await render();
    await select('alpha');
    expect(listHidden()).toBe(true);
    expect(action('Expand')).toBeNull();
    expect(action('Close')).toBeNull();
    expect(one('.flr-list-detail__back')?.textContent?.trim()).toBe('Back to list');
  });

  it('moves focus into the panel when the focused row gets hidden', async () => {
    const { rows, settle, panel } = await render();
    rows()[0].focus();
    rows()[0].click();
    await settle();
    expect(document.activeElement).toBe(panel());
  });

  it('goes back to the list and the row it came from', async () => {
    const { host, rows, settle, one, listHidden } = await render();
    rows()[2].focus();
    rows()[2].click();
    await settle();
    one<HTMLButtonElement>('.flr-list-detail__back')?.click();
    await settle();
    expect(host.selected()).toBeNull();
    expect(listHidden()).toBe(false);
    expect(document.activeElement).toBe(rows()[2]);
  });
});

describe('list detail leave animation', () => {
  function holdAnimations() {
    let finish = () => undefined as void;
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const getAnimations = vi
      .spyOn(Element.prototype as { getAnimations(): object[] }, 'getAnimations')
      .mockReturnValue([{ finished }]);
    return { finish, restore: () => getAnimations.mockRestore() };
  }

  it('keeps the panel, its content and the layout until the animation ends', async () => {
    const { select, root, panes, settle } = await render(undefined, true);
    await select('alpha');
    const animation = holdAnimations();
    await select(null);
    const leaving = root.querySelector<HTMLElement>('.flr-list-detail__panel--leaving');
    expect(leaving?.inert).toBe(true);
    expect(leaving?.querySelector('.body')?.textContent).toBe('Details of alpha');
    expect(panes()).toHaveLength(2);
    animation.finish();
    await settle();
    expect(root.querySelector('.flr-list-detail__panel')).toBeNull();
    expect(panes()).toHaveLength(1);
    animation.restore();
  });

  it('holds the placeholder back until the panel has left', async () => {
    const { select, one, settle } = await render((host) => host.withPlaceholder.set(true), true);
    await select('alpha');
    const animation = holdAnimations();
    await select(null);
    expect(one('.stats')).toBeNull();
    animation.finish();
    await settle();
    expect(one('.stats')).not.toBeNull();
    animation.restore();
  });

  it('reopens during the leave without closing afterwards', async () => {
    const { select, panel, one, settle, panes } = await render(undefined, true);
    await select('alpha');
    const animation = holdAnimations();
    await select(null);
    await select('beta');
    animation.finish();
    await settle();
    expect(panel()).not.toBeNull();
    expect(one('.flr-list-detail__panel--leaving')).toBeNull();
    expect(one('.body')?.textContent).toBe('Details of beta');
    expect(panes()).toHaveLength(2);
    animation.restore();
  });
});
