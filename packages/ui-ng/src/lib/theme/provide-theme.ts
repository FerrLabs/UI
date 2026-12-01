import { type EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';
import { ThemeService } from './theme.service';

export function provideTheme(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    inject(ThemeService);
  });
}
