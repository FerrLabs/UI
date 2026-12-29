import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { landingTitleId } from './landing-id';
import type { LandingFaq } from './landing.model';

@Component({
  selector: 'flr-landing-faq',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconMarkupDirective],
  templateUrl: './landing-faq.component.html',
  styleUrls: ['./landing-shared.css', './landing-faq.component.css'],
})
export class LandingFaqComponent {
  readonly faq = input.required<LandingFaq>();

  protected readonly titleId = landingTitleId('faq');

  protected readonly chevron = GLYPHS_16.chevronDown;
}
