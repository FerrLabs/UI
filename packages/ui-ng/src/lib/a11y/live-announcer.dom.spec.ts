import '@angular/compiler';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { injectLiveAnnouncer } from './live-announcer';

function liveElement(): HTMLElement {
  const element = document.querySelector<HTMLElement>('.cdk-live-announcer-element');
  if (!element) throw new Error('no live announcer element');
  return element;
}

describe('injectLiveAnnouncer', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('hides the announcement from view in an app that ships no CDK stylesheet', async () => {
    TestBed.resetTestEnvironment();
    TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });

    const announcer = TestBed.runInInjectionContext(injectLiveAnnouncer);
    void announcer.announce('Langue: Français');

    const style = getComputedStyle(liveElement());
    expect(style.position).toBe('absolute');
    expect(style.width).toBe('1px');
    expect(style.height).toBe('1px');
    expect(style.overflow).toBe('hidden');
  });

  it('keeps the announcement readable by screen readers', () => {
    TestBed.resetTestEnvironment();
    TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });

    TestBed.runInInjectionContext(injectLiveAnnouncer);

    const element = liveElement();
    const style = getComputedStyle(element);
    expect(element.getAttribute('aria-live')).toBe('polite');
    expect(style.display).not.toBe('none');
    expect(style.visibility).not.toBe('hidden');
  });
});
