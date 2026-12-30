import '@angular/compiler';
import type { ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pressKey, renderComponent } from '../testing/dom-harness';
import { ComboboxComponent } from './combobox.component';
import template from './combobox.component.html?raw';
import type { ComboboxOption } from './combobox.model';

const OPTIONS: readonly ComboboxOption[] = [
  { value: 'api', label: 'Backend API', disabled: true, disabledReason: 'Linked to Mobile' },
  { value: 'web', label: 'Web app', hint: 'ferr_web' },
  { value: 'docs', label: 'Docs' },
];

let fixture: ComponentFixture<ComboboxComponent>;

async function render(inputs: Record<string, unknown> = {}) {
  fixture = await renderComponent(ComboboxComponent, template, {
    options: OPTIONS,
    ariaLabel: 'Project',
    ...inputs,
  });
  const change = vi.fn();
  fixture.componentInstance.registerOnChange(change);
  return { component: fixture.componentInstance, change };
}

function query<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

const trigger = () => query<HTMLButtonElement>('.flr-ms__trigger');
const search = () => query<HTMLInputElement>('.flr-ms__search');
const grid = () => document.querySelector<HTMLTableElement>('table[role="grid"]');
const cells = () => [...document.querySelectorAll<HTMLTableCellElement>('tbody td')];
const rowButton = (index: number) =>
  query<HTMLButtonElement>(`tbody tr:nth-child(${index + 1}) button`);
const activeCell = () =>
  document.getElementById(search().getAttribute('aria-activedescendant') ?? '');

async function click(element: HTMLElement) {
  element.click();
  await fixture.whenStable();
}

async function press(element: Element, key: string, init?: KeyboardEventInit) {
  const notPrevented = pressKey(element, key, init);
  await fixture.whenStable();
  return notPrevented;
}

async function type(text: string) {
  search().value = text;
  search().dispatchEvent(new Event('input', { bubbles: true }));
  await fixture.whenStable();
}

async function setInput(name: string, value: unknown) {
  fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  fixture.destroy();
  document.body.replaceChildren();
});

describe('ComboboxComponent trigger', () => {
  it('is a native button that names the field and its value and announces a closed grid popup', async () => {
    const { component } = await render({ placeholder: 'Choose', triggerId: 'project' });
    expect(trigger().tagName).toBe('BUTTON');
    expect(trigger().type).toBe('button');
    expect(trigger().hasAttribute('role')).toBe(false);
    expect(trigger().id).toBe('project');
    expect(trigger().getAttribute('aria-label')).toBe('Project: Choose');
    expect(trigger().getAttribute('aria-haspopup')).toBe('grid');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().hasAttribute('aria-controls')).toBe(false);

    component.writeValue('web');
    await fixture.whenStable();
    expect(trigger().getAttribute('aria-label')).toBe('Project: Web app');
    expect(trigger().textContent?.trim()).toBe('Web app');
  });

  it('exposes the invalid and disabled states', async () => {
    const { component } = await render({ invalid: true });
    expect(trigger().getAttribute('aria-invalid')).toBe('true');
    component.setDisabledState(true);
    await fixture.whenStable();
    expect(trigger().disabled).toBe(true);
    await click(trigger());
    expect(grid()).toBeNull();
  });

  it('opens on click, controls the grid and focuses the search, then closes on a second click', async () => {
    await render();
    await click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(grid()?.id);
    expect(document.activeElement).toBe(search());
    await click(trigger());
    expect(grid()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it.each(['ArrowDown', 'ArrowUp'])('%s opens the panel', async (key) => {
    await render();
    expect(await press(trigger(), key)).toBe(false);
    expect(grid()).not.toBeNull();
  });
});

describe('ComboboxComponent grid', () => {
  it('wires the search to a named grid with one selectable cell per option', async () => {
    const { component } = await render();
    component.writeValue('docs');
    await click(trigger());
    expect(search().getAttribute('role')).toBe('combobox');
    expect(search().getAttribute('aria-haspopup')).toBe('grid');
    expect(search().getAttribute('aria-controls')).toBe(grid()?.id);
    expect(grid()?.getAttribute('aria-label')).toBe('Project');
    expect(grid()?.querySelector('thead th')?.textContent?.trim()).toBe('Project');
    expect(cells().map((cell) => cell.getAttribute('aria-selected'))).toEqual([
      'false',
      'false',
      'true',
    ]);
    expect(activeCell()).toBe(cells()[2]);
  });

  it('keeps focus on the search and the rows out of the tab order', async () => {
    await render();
    await click(trigger());
    expect(cells().map((cell) => cell.querySelector('button')?.tabIndex)).toEqual([-1, -1, -1]);
    const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    rowButton(1).dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(true);
  });

  it('selects the clicked row, closes and gives focus back to the trigger', async () => {
    const { change } = await render();
    await click(trigger());
    await click(rowButton(1));
    expect(change).toHaveBeenCalledExactlyOnceWith('web');
    expect(grid()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(trigger().textContent?.trim()).toBe('Web app');
  });

  it('marks a disabled row, shows its reason and does not select it', async () => {
    const { change } = await render();
    await click(trigger());
    expect(cells()[0]?.getAttribute('aria-disabled')).toBe('true');
    expect(rowButton(0).getAttribute('aria-disabled')).toBe('true');
    expect(cells()[0]?.textContent).toContain('Linked to Mobile');
    expect(cells()[1]?.hasAttribute('aria-disabled')).toBe(false);
    await click(rowButton(0));
    expect(change).not.toHaveBeenCalled();
    expect(grid()).not.toBeNull();
  });

  it('does not select a row kept on screen while its replacement loads', async () => {
    const { change } = await render({ localFilter: false });
    await click(trigger());
    await setInput('loading', true);
    await setInput('options', []);
    expect(cells()).toHaveLength(3);
    expect(grid()?.getAttribute('aria-busy')).toBe('true');
    expect(search().hasAttribute('aria-activedescendant')).toBe(false);
    await click(rowButton(1));
    expect(change).not.toHaveBeenCalled();
  });

  it('leaves no option cell when nothing matches and says so', async () => {
    await render();
    await click(trigger());
    await type('zzz');
    expect(cells()).toHaveLength(0);
    expect(search().hasAttribute('aria-activedescendant')).toBe(false);
    expect(query('output').textContent).toBe('No match.');
  });
});

describe('ComboboxComponent search keyboard', () => {
  it('moves the active cell with the arrows, through disabled rows, and selects with Enter', async () => {
    const { change } = await render();
    await click(trigger());
    expect(activeCell()).toBe(cells()[1]);
    await press(search(), 'ArrowUp');
    expect(activeCell()).toBe(cells()[0]);
    await press(search(), 'Enter');
    expect(change).not.toHaveBeenCalled();
    await press(search(), 'ArrowDown');
    await press(search(), 'ArrowDown');
    expect(activeCell()).toBe(cells()[2]);
    expect(rowButton(2).classList).toContain('flr-cb__row--active');
    expect(document.activeElement).toBe(search());
    await press(search(), 'Enter');
    expect(change).toHaveBeenCalledExactlyOnceWith('docs');
    expect(grid()).toBeNull();
  });

  it('points at the first match after typing', async () => {
    await render();
    await click(trigger());
    await type('docs');
    expect(cells()).toHaveLength(1);
    expect(activeCell()).toBe(cells()[0]);
  });

  it.each(['Home', 'End'])('leaves %s to the text caret', async (key) => {
    await render();
    await click(trigger());
    expect(await press(search(), key)).toBe(true);
    expect(activeCell()).toBe(cells()[1]);
  });

  it('Escape closes without selecting and returns to the trigger', async () => {
    const { change } = await render();
    await click(trigger());
    await press(search(), 'Escape');
    expect(grid()).toBeNull();
    expect(change).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger());
  });

  it('Tab closes the panel when the search is the last stop', async () => {
    await render();
    await click(trigger());
    expect(await press(search(), 'Tab')).toBe(false);
    expect(grid()).toBeNull();
  });
});

describe('ComboboxComponent paging actions', () => {
  it('Load more asks for a page, keeps focus on the search and appends rows', async () => {
    const { component } = await render({ hasMore: true });
    const loadMore = vi.fn();
    component.loadMore.subscribe(loadMore);
    await click(trigger());
    await click(query<HTMLButtonElement>('.flr-cb__action--more'));
    expect(loadMore).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(search());
    await setInput('options', [...OPTIONS, { value: 'cli', label: 'CLI' }]);
    expect(cells()).toHaveLength(4);
    expect(query('output').textContent).toBe('4 results loaded.');
  });

  it('asks for a page when the list scrolls near its end', async () => {
    const { component } = await render({ hasMore: true });
    const loadMore = vi.fn();
    component.loadMore.subscribe(loadMore);
    await click(trigger());
    query('.flr-ms__list').dispatchEvent(new Event('scroll'));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });

  it('Try again is reached with the down arrow and emits retry', async () => {
    const { component } = await render({ error: 'Could not load projects.' });
    const retry = vi.fn();
    component.retry.subscribe(retry);
    await click(trigger());
    expect(query('[role="alert"]').textContent).toContain('Could not load projects.');
    await press(search(), 'ArrowDown');
    await press(search(), 'ArrowDown');
    const action = query<HTMLButtonElement>('.flr-cb__action');
    expect(document.activeElement).toBe(action);
    await click(action);
    expect(retry).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(search());
  });
});
