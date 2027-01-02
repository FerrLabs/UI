import { InjectionToken } from '@angular/core';

export interface LandingAction {
  readonly label: string;
  readonly href: string;
}

export interface LandingShotSize {
  readonly width: number;
  readonly height: number;
}

export const LANDING_SCREENSHOTS_PATH = new InjectionToken<string>('LANDING_SCREENSHOTS_PATH', {
  providedIn: 'root',
  factory: () => '/screenshots',
});

export interface LandingShot {
  readonly kind: 'shot';
  readonly name: string;
  readonly alt: string;
  readonly wide: LandingShotSize;
  readonly narrow: LandingShotSize;
}

export interface LandingCode {
  readonly kind: 'code';
  readonly label: string;
  readonly lines: readonly string[];
}

export type LandingVisual = LandingShot | LandingCode;

export interface LandingHero {
  readonly title: string;
  readonly lead: string;
  readonly primary: LandingAction;
  readonly secondary: LandingAction;
  readonly visual: LandingVisual | null;
}

export interface LandingFact {
  readonly value: string;
  readonly label: string;
}

export interface LandingProof {
  readonly label: string;
  readonly facts: readonly LandingFact[];
}

export interface LandingFeature {
  readonly title: string;
  readonly body: string;
  readonly visual: LandingVisual;
  readonly link?: LandingAction;
}

export interface LandingFeatures {
  readonly anchor?: string;
  readonly title: string;
  readonly items: readonly LandingFeature[];
}

export interface LandingStep {
  readonly title: string;
  readonly body: string;
}

export interface LandingSteps {
  readonly title: string;
  readonly items: readonly LandingStep[];
  readonly visual: LandingVisual | null;
}

export interface LandingPlan {
  readonly name: string;
  readonly price: string;
  readonly unit: string;
  readonly tagline: string;
}

export interface LandingPlans {
  readonly title: string;
  readonly items: readonly LandingPlan[];
  readonly link: LandingAction;
}

export interface LandingQuestion {
  readonly question: string;
  readonly answer: string;
}

export interface LandingFaq {
  readonly anchor?: string;
  readonly title: string;
  readonly items: readonly LandingQuestion[];
}

export interface LandingClosing {
  readonly anchor?: string;
  readonly title: string;
  readonly lead: string;
  readonly action: LandingAction | null;
}

export interface LandingContent {
  readonly hero: LandingHero;
  readonly proof: LandingProof | null;
  readonly features: LandingFeatures;
  readonly steps: LandingSteps | null;
  readonly plans: LandingPlans | null;
  readonly faq: LandingFaq | null;
  readonly closing: LandingClosing;
}
