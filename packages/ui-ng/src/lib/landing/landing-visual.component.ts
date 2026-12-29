import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { LandingShot, LandingVisual } from './landing.model';

type ShotTheme = 'light' | 'dark';

const SCREENSHOTS = '/screenshots';
const WIDE_DENSITIES = [1, 2];
const NARROW_DENSITY = 2;

function shotFile(shot: LandingShot, layout: 'wide' | 'narrow', theme: ShotTheme, width: number) {
  return `${SCREENSHOTS}/${shot.name}-${layout}-${theme}-${width}.webp`;
}

@Component({
  selector: 'flr-landing-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-visual.component.html',
  styleUrl: './landing-visual.component.css',
})
export class LandingVisualComponent {
  readonly visual = input.required<LandingVisual>();
  readonly sizes = input.required<string>();
  readonly priority = input(false);

  protected readonly themes: readonly ShotTheme[] = ['light', 'dark'];
  protected readonly narrowMedia = '(max-width: 640px)';

  protected loading(theme: ShotTheme): 'eager' | 'lazy' {
    return this.priority() && theme === 'light' ? 'eager' : 'lazy';
  }

  protected wideSrc(shot: LandingShot, theme: ShotTheme): string {
    return shotFile(shot, 'wide', theme, shot.wide.width);
  }

  protected wideSrcset(shot: LandingShot, theme: ShotTheme): string {
    return WIDE_DENSITIES.map((density) => shot.wide.width * density)
      .map((width) => `${shotFile(shot, 'wide', theme, width)} ${width}w`)
      .join(', ');
  }

  protected narrowSrcset(shot: LandingShot, theme: ShotTheme): string {
    return shotFile(shot, 'narrow', theme, shot.narrow.width * NARROW_DENSITY);
  }
}
