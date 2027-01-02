import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { LandingProof } from './landing.model';

@Component({
  selector: 'flr-landing-proof',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-proof.component.html',
  styleUrls: ['./landing-shared.css', './landing-proof.component.css'],
})
export class LandingProofComponent {
  readonly proof = input.required<LandingProof | null>();
}
