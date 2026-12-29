import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LandingVisualComponent } from './landing-visual.component';
import { landingTitleId } from './landing-id';
import type { LandingSteps } from './landing.model';

@Component({
  selector: 'flr-landing-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LandingVisualComponent],
  templateUrl: './landing-steps.component.html',
  styleUrls: ['./landing-shared.css', './landing-steps.component.css'],
})
export class LandingStepsComponent {
  readonly steps = input.required<LandingSteps>();

  protected readonly titleId = landingTitleId('steps');

  protected readonly visualSizes = '(max-width: 900px) calc(100vw - 40px), 540px';
}
