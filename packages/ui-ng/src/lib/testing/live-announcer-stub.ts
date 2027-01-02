import type { Provider } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { _CdkPrivateStyleLoader } from '@angular/cdk/private';

export function provideLiveAnnouncerStub(announce: (...args: never[]) => unknown): Provider[] {
  return [
    { provide: LiveAnnouncer, useValue: { announce } },
    { provide: _CdkPrivateStyleLoader, useValue: { load: () => undefined } },
  ];
}
