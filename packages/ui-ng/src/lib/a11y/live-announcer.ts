import { inject } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { _CdkPrivateStyleLoader, _VisuallyHiddenLoader } from '@angular/cdk/private';

export function injectLiveAnnouncer(): LiveAnnouncer {
  inject(_CdkPrivateStyleLoader).load(_VisuallyHiddenLoader);
  return inject(LiveAnnouncer);
}
