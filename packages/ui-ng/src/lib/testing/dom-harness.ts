import '@angular/compiler';
import {
  provideZonelessChangeDetection,
  ɵresolveComponentResources,
  type Type,
} from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ServerTestingModule, platformServerTesting } from '@angular/platform-server/testing';

export async function renderFixture<T>(
  component: Type<T>,
  templates: Readonly<Record<string, string>>,
): Promise<ComponentFixture<T>> {
  await ɵresolveComponentResources((url) => Promise.resolve(templates[url] ?? ''));
  TestBed.resetTestEnvironment();
  TestBed.initTestEnvironment(ServerTestingModule, platformServerTesting());
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return fixture;
}

export async function renderBrowserFixture<T>(
  component: Type<T>,
  templates: Readonly<Record<string, string>>,
  animationsEnabled = false,
): Promise<ComponentFixture<T>> {
  await ɵresolveComponentResources((url) => Promise.resolve(templates[url] ?? ''));
  TestBed.resetTestEnvironment();
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection()],
    animationsEnabled,
  });
  const fixture = TestBed.createComponent(component);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  return fixture;
}

export function fire(target: Element, type: string, properties: object = {}): Event {
  const view = target.ownerDocument.defaultView as typeof globalThis;
  const event = new view.Event(type, { bubbles: true, cancelable: true });
  target.dispatchEvent(Object.assign(event, properties));
  return event;
}

export async function renderComponent<T>(
  type: Type<T>,
  template: string,
  inputs: Record<string, unknown> = {},
): Promise<ComponentFixture<T>> {
  TestBed.resetTestEnvironment();
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  TestBed.overrideComponent(type, {
    set: { template, templateUrl: undefined, styles: [], styleUrls: undefined },
  });
  const fixture = TestBed.createComponent(type);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  return fixture;
}

export function pressKey(target: Element, key: string, init: KeyboardEventInit = {}): boolean {
  return target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
}
