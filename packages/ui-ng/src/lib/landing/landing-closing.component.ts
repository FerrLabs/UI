import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { landingTitleId } from './landing-id';
import type { LandingClosing } from './landing.model';

@Component({
  selector: 'flr-landing-closing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  templateUrl: './landing-closing.component.html',
  styleUrls: ['./landing-shared.css', './landing-closing.component.css'],
})
export class LandingClosingComponent {
  readonly closing = input.required<LandingClosing>();

  protected readonly titleId = landingTitleId('closing');
}
