import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { LandingVisualComponent } from './landing-visual.component';
import type { LandingFeature } from './landing.model';

@Component({
  selector: 'flr-landing-feature',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconMarkupDirective, LandingVisualComponent],
  host: { '[class.flr-landing-feature--flipped]': 'flip()' },
  templateUrl: './landing-feature.component.html',
  styleUrls: ['./landing-shared.css', './landing-feature.component.css'],
})
export class LandingFeatureComponent {
  readonly feature = input.required<LandingFeature>();
  readonly flip = input(false);

  protected readonly visualSizes = '(max-width: 900px) calc(100vw - 40px), 760px';
  protected readonly arrow = GLYPHS_16.arrowRight;
}
