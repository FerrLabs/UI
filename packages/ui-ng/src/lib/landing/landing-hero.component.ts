import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { LandingVisualComponent } from './landing-visual.component';
import type { LandingHero } from './landing.model';

@Component({
  selector: 'flr-landing-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, LandingVisualComponent],
  templateUrl: './landing-hero.component.html',
  styleUrls: ['./landing-shared.css', './landing-hero.component.css'],
})
export class LandingHeroComponent {
  readonly hero = input.required<LandingHero>();

  protected readonly visualSizes =
    '(max-width: 768px) calc(100vw - 40px), min(100vw - 80px, 1360px)';
}
