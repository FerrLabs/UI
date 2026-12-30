import '@angular/compiler';
import { ElementRef } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHarness, setInput } from '../testing/component-harness';
import { SiteLocaleLinkDirective } from './site-locale-link.directive';

function setup() {
  const focus = vi.fn();
  const harness = createHarness([{ provide: ElementRef, useValue: { nativeElement: { focus } } }]);
  return { link: harness.create(() => new SiteLocaleLinkDirective()), focus };
}

class Probe extends SiteLocaleLinkDirective {
  choose(): void {
    this.remember();
  }
  auxClick(button: number): void {
    this.rememberMiddleClick({ button } as MouseEvent);
  }
}

describe('SiteLocaleLinkDirective', () => {
  afterEach(() => vi.unstubAllGlobals());

  function probe() {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { setItem });
    const link = createHarness([{ provide: ElementRef, useValue: { nativeElement: {} } }]).create(
      () => new Probe(),
    );
    setInput(link.locale, 'fr');
    return { link, setItem };
  }

  it('remembers its locale as the language preference when chosen', () => {
    const { link, setItem } = probe();
    link.choose();
    expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
  });

  it('remembers its locale when opened in a new tab with the middle button', () => {
    const { link, setItem } = probe();
    link.auxClick(1);
    expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
  });

  it('does not take a right click for a language choice', () => {
    const { link, setItem } = probe();
    link.auxClick(2);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('focuses its host anchor', () => {
    const { link, focus } = setup();
    link.focus();
    expect(focus).toHaveBeenCalledOnce();
  });

  it('labels itself with the endonym for typeahead', () => {
    const { link } = setup();
    setInput(link.endonym, 'Français');
    expect(link.getLabel()).toBe('Français');
  });
});
