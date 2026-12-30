import '@angular/compiler';
import {
  provideZonelessChangeDetection,
  ɵresolveComponentResources,
  type Type,
} from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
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

export function fire(target: Element, type: string, properties: object = {}): Event {
  const event = target.ownerDocument.createEvent('Event');
  event.initEvent(type, true, true);
  target.dispatchEvent(Object.assign(event, properties));
  return event;
}
