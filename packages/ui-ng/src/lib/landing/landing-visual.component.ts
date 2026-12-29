import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { LANDING_SCREENSHOTS_PATH, type LandingShot, type LandingVisual } from './landing.model';

type ShotTheme = 'light' | 'dark';
type ShotLayout = 'wide' | 'narrow';

const WIDE_DENSITIES = [1, 2];
const NARROW_DENSITY = 2;

let nextId = 0;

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

  private readonly screenshots = inject(LANDING_SCREENSHOTS_PATH).replace(/\/+$/, '');
  private readonly output = viewChild<ElementRef<HTMLElement>>('output');

  protected readonly themes: readonly ShotTheme[] = ['light', 'dark'];
  protected readonly narrowMedia = '(max-width: 640px)';
  protected readonly labelId = `flr-landing-visual-${nextId++}-label`;
  protected readonly scrollable = signal(false);

  constructor() {
    afterRenderEffect((onCleanup) => {
      this.visual();
      const output = this.output()?.nativeElement;
      if (!output) return;
      const observer = new ResizeObserver(() =>
        this.scrollable.set(output.scrollWidth > output.clientWidth),
      );
      observer.observe(output);
      onCleanup(() => observer.disconnect());
    });
  }

  protected loading(theme: ShotTheme): 'eager' | 'lazy' {
    return this.priority() && theme === 'light' ? 'eager' : 'lazy';
  }

  protected wideSrc(shot: LandingShot, theme: ShotTheme): string {
    return this.shotFile(shot, 'wide', theme, shot.wide.width);
  }

  protected wideSrcset(shot: LandingShot, theme: ShotTheme): string {
    return WIDE_DENSITIES.map((density) => shot.wide.width * density)
      .map((width) => `${this.shotFile(shot, 'wide', theme, width)} ${width}w`)
      .join(', ');
  }

  protected narrowSrcset(shot: LandingShot, theme: ShotTheme): string {
    return this.shotFile(shot, 'narrow', theme, shot.narrow.width * NARROW_DENSITY);
  }

  private shotFile(shot: LandingShot, layout: ShotLayout, theme: ShotTheme, width: number): string {
    return `${this.screenshots}/${shot.name}-${layout}-${theme}-${width}.webp`;
  }
}
