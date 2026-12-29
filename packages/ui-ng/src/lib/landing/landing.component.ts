import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LandingClosingComponent } from './landing-closing.component';
import { LandingFaqComponent } from './landing-faq.component';
import { LandingFeatureComponent } from './landing-feature.component';
import { LandingHeroComponent } from './landing-hero.component';
import { LandingPlansComponent } from './landing-plans.component';
import { LandingProofComponent } from './landing-proof.component';
import { LandingStepsComponent } from './landing-steps.component';
import { landingTitleId } from './landing-id';
import type { LandingContent } from './landing.model';

@Component({
  selector: 'flr-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LandingHeroComponent,
    LandingProofComponent,
    LandingFeatureComponent,
    LandingStepsComponent,
    LandingPlansComponent,
    LandingFaqComponent,
    LandingClosingComponent,
  ],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing-shared.css', './landing.component.css'],
})
export class LandingComponent {
  readonly content = input.required<LandingContent>();

  protected readonly titleId = landingTitleId('features');
}
