import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CardComponent } from '../card/card.component';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { landingTitleId } from './landing-id';
import type { LandingPlans } from './landing.model';

@Component({
  selector: 'flr-landing-plans',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardComponent, IconMarkupDirective],
  templateUrl: './landing-plans.component.html',
  styleUrls: ['./landing-shared.css', './landing-plans.component.css'],
})
export class LandingPlansComponent {
  readonly plans = input.required<LandingPlans>();

  protected readonly titleId = landingTitleId('plans');

  protected readonly arrow = GLYPHS_16.arrowRight;
}
