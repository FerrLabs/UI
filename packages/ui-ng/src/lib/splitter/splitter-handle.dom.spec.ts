import '@angular/compiler';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fire, renderFixture } from '../testing/dom-harness';
import { SplitterComponent, type SplitterResizeEvent } from './splitter.component';
import type { SplitterOrientation } from './splitter-model';
import paneTemplate from './splitter-pane.component.html?raw';
import { SplitterPaneComponent } from './splitter-pane.component';
import splitterTemplate from './splitter.component.html?raw';

@Component({
  selector: 'flr-splitter-handle-host',
  imports: [SplitterComponent, SplitterPaneComponent],
  template: `
    <flr-splitter
      [orientation]="orientation()"
      [stacked]="stacked()"
      (resizeEnd)="resized.push($event)"
    >
      <flr-splitter-pane
        label="Sidebar"
        defaultSize="30%"
        minSize="10%"
        maxSize="60%"
        [collapsible]="collapsible()"
        [(collapsed)]="collapsed"
      />
      <flr-splitter-pane label="Content" />
    </flr-splitter>
  `,
})
class HandleHost {
  readonly orientation = signal<SplitterOrientation>('horizontal');
  readonly stacked = signal(false);
  readonly collapsible = signal(false);
  readonly collapsed = signal(false);
  readonly resized: SplitterResizeEvent[] = [];
}

async function render() {
  const fixture = await renderFixture(HandleHost, {
    './splitter.component.html': splitterTemplate,
    './splitter-pane.component.html': paneTemplate,
  });
  const host = fixture.componentInstance;
  const root = fixture.nativeElement as HTMLElement;
  const splitter = fixture.debugElement.query(By.directive(SplitterComponent))
    .componentInstance as SplitterComponent;
  await fixture.whenStable();

  const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
  const handles = () => [...root.querySelectorAll<HTMLInputElement>('.flr-pane__range')];
  const range = handles()[0];
  const focus = vi.spyOn(range, 'focus');
  const captured = new Set<number>();
  Object.assign(range, {
    setPointerCapture: (id: number) => captured.add(id),
    hasPointerCapture: (id: number) => captured.has(id),
    releasePointerCapture: (id: number) => captured.delete(id),
  });

  const send = (type: string, properties: object = {}) => {
    const event = fire(range, type, properties);
    fixture.detectChanges();
    return event;
  };
  return {
    host,
    splitter,
    root,
    range,
    handles,
    focus,
    captured,
    announce,
    send,
    update: (change: () => void) => {
      change();
      fixture.detectChanges();
    },
    press: (key: string, modifiers: Partial<KeyboardEvent> = {}) =>
      send('keydown', { key, ...modifiers }),
    pointer: (type: string, clientX: number, clientY = 0) =>
      send(type, { button: 0, pointerId: 1, clientX, clientY }),
    slideTo: (value: number) => {
      range.value = String(value);
      return send('input');
    },
    paneFlex: () => root.querySelector<HTMLElement>('flr-splitter-pane')?.style.flex,
  };
}

class MeasuredResizeObserver {
  constructor(private readonly notify: (entries: object[]) => void) {}
  observe(): void {
    this.notify([{ contentRect: { width: 1000, height: 500 } }]);
  }
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', MeasuredResizeObserver);
  vi.stubGlobal('getComputedStyle', () => ({ direction: 'ltr' }));
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('splitter handle semantics', () => {
  it('is a labelled native slider that controls the pane before it', async () => {
    const { range, root } = await render();
    expect(range.tagName).toBe('INPUT');
    expect(range.type).toBe('range');
    expect(range.hasAttribute('role')).toBe(false);
    expect(range.hasAttribute('tabindex')).toBe(false);
    expect(range.getAttribute('aria-label')).toBe('Resize Sidebar');
    expect(range.getAttribute('aria-controls')).toBe(root.querySelector('flr-splitter-pane')?.id);
  });

  it('exposes the pane size and its bounds as percentages', async () => {
    const { range } = await render();
    expect([range.min, range.max, range.value]).toEqual(['10', '60', '30']);
    expect(range.getAttribute('aria-valuetext')).toBe('30%');
  });

  it('stays out of the form it is rendered in', async () => {
    const { range } = await render();
    expect(range.getAttribute('form')).toBe('');
  });

  it('follows the axis the handle moves along', async () => {
    const { host, range, update } = await render();
    const row = () => range.parentElement?.classList.contains('flr-pane__handle--row');
    expect(range.getAttribute('aria-orientation')).toBe('horizontal');
    expect(row()).toBe(false);
    update(() => host.orientation.set('vertical'));
    expect(range.getAttribute('aria-orientation')).toBe('vertical');
    expect(row()).toBe(true);
  });

  it('renders one handle between two panes and none once stacked', async () => {
    const { host, handles, update } = await render();
    expect(handles()).toHaveLength(1);
    update(() => host.stacked.set(true));
    expect(handles()).toHaveLength(0);
  });

  it('reports an empty range for a collapsed pane and stays available to expand it', async () => {
    const { host, range, handles, update } = await render();
    update(() => {
      host.collapsible.set(true);
      host.collapsed.set(true);
    });
    expect(handles()).toHaveLength(1);
    expect([range.min, range.value]).toEqual(['0', '0']);
    expect(range.getAttribute('aria-valuetext')).toBe('0%');
  });
});

describe('splitter handle keyboard', () => {
  it.each([
    ['ArrowRight', {}, '31'],
    ['ArrowLeft', {}, '29'],
    ['ArrowRight', { shiftKey: true }, '35'],
    ['Home', {}, '10'],
    ['End', {}, '60'],
  ])('%s %o resizes the pane and blocks the native step', async (key, modifiers, expected) => {
    const { range, press, host } = await render();
    expect(press(key, modifiers).defaultPrevented).toBe(true);
    expect(range.value).toBe(expected);
    expect(host.resized).toHaveLength(1);
  });

  it('moves a vertical splitter with the vertical arrows', async () => {
    const { host, range, press, update } = await render();
    update(() => host.orientation.set('vertical'));
    press('ArrowDown');
    expect(range.value).toBe('32');
    press('ArrowRight');
    expect(range.value).toBe('32');
  });

  it.each([
    ['ArrowUp', {}],
    ['PageDown', {}],
    ['ArrowRight', { altKey: true }],
    ['Home', { ctrlKey: true }],
  ])('%s %o reaches the browser but its native step is undone', async (key, modifiers) => {
    const { host, range, press, slideTo } = await render();
    expect(press(key, modifiers).defaultPrevented).toBe(false);
    slideTo(31);
    expect(range.value).toBe('30');
    expect(host.resized).toHaveLength(0);
  });

  it('leaves Tab to the browser', async () => {
    const { press } = await render();
    expect(press('Tab').defaultPrevented).toBe(false);
  });

  it('collapses and expands with Enter', async () => {
    const { host, range, press, update } = await render();
    update(() => host.collapsible.set(true));
    press('Enter');
    expect(host.collapsed()).toBe(true);
    expect(range.value).toBe('0');
    press('Enter');
    expect(host.collapsed()).toBe(false);
    expect(range.value).toBe('30');
  });
});

describe('splitter handle pointer', () => {
  it('drags the pane, captures the pointer and focuses the slider', async () => {
    const { host, range, focus, captured, pointer, paneFlex } = await render();
    expect(pointer('pointerdown', 300).defaultPrevented).toBe(true);
    expect(captured.has(1)).toBe(true);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    pointer('pointermove', 400);
    pointer('pointerup', 400);
    expect(captured.has(1)).toBe(false);
    expect(range.value).toBe('40');
    expect(paneFlex()).toBe('0 0 400px');
    expect(host.resized).toHaveLength(1);
  });

  it.each(['pointercancel', 'lostpointercapture'])('ends the drag on %s', async (type) => {
    const { host, splitter, pointer } = await render();
    pointer('pointerdown', 300);
    pointer(type, 350);
    expect(splitter.dragging()).toBe(false);
    expect(host.resized).toHaveLength(1);
  });

  it('resets the sizes on double click', async () => {
    const { range, press, send, announce } = await render();
    press('End');
    send('dblclick');
    expect(range.value).toBe('30');
    expect(announce).toHaveBeenLastCalledWith('Panes reset to default sizes', 'polite');
  });
});

describe('splitter handle native slider changes', () => {
  it('applies a value set by assistive technology', async () => {
    const { host, range, slideTo, paneFlex, announce } = await render();
    slideTo(45);
    expect(range.value).toBe('45');
    expect(paneFlex()).toBe('0 0 450px');
    expect(host.resized).toHaveLength(1);
    expect(announce).toHaveBeenLastCalledWith('Sidebar 45 percent', 'polite');
  });

  it('puts the slider back when the size cannot change', async () => {
    const { host, range, slideTo, update } = await render();
    update(() => {
      host.collapsible.set(true);
      host.collapsed.set(true);
    });
    slideTo(45);
    expect(range.value).toBe('0');
  });

  it('ignores the values the browser derives from a touch, then listens again', async () => {
    const { host, range, send, slideTo } = await render();
    send('touchstart');
    slideTo(55);
    send('touchend');
    slideTo(55);
    expect(range.value).toBe('30');
    expect(host.resized).toHaveLength(0);
    await new Promise((resolve) => setTimeout(resolve));
    slideTo(55);
    expect(range.value).toBe('55');
  });

  it('keeps native input and change events inside the splitter', async () => {
    const { root, slideTo, send } = await render();
    const leaked = vi.fn();
    root.addEventListener('input', leaked);
    root.addEventListener('change', leaked);
    slideTo(45);
    send('change');
    expect(leaked).not.toHaveBeenCalled();
  });
});
