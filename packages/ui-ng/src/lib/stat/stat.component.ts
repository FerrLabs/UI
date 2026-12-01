import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';

export type StatDelta = 'up' | 'down' | 'flat';

@Component({
  selector: 'flr-stat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconMarkupDirective],
  template: `
    <div class="flr-stat">
      <div class="flr-stat__label mono">{{ label() }}</div>
      <div class="flr-stat__row">
        <span class="flr-stat__value">{{ value() }}</span>
        @if (delta(); as d) {
          <span class="flr-stat__delta mono" [style.color]="deltaColor()">
            <span
              class="flr-stat__delta-icon"
              aria-hidden="true"
              [flrIconMarkup]="deltaIcon()"
            ></span>
            {{ d }}
          </span>
          @if (deltaLabel(); as note) {
            <span class="flr-stat__delta-label">{{ note }}</span>
          }
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: contents;
    }
    .flr-stat {
      background: var(--color-card, #ffffff);
      border: 1px solid var(--color-rule, rgba(30, 41, 59, 0.14));
      border-radius: var(--radius-card, 16px);
      corner-shape: var(--corner-shape, round);
      padding: 20px;
    }
    .flr-stat__label {
      font-size: var(--label-size, 11px);
      letter-spacing: var(--label-tracking, 0.14em);
      text-transform: uppercase;
      color: var(--color-fg-3, var(--color-ink-3, #64748b));
      margin-bottom: 12px;
    }
    .flr-stat__row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 10px;
    }
    .flr-stat__value {
      font-family: var(--font-sans, 'Fraunces', Georgia, ui-serif, serif);
      font-weight: 700;
      font-size: 32px;
      letter-spacing: -0.025em;
      line-height: 1;
      font-variant-numeric: tabular-nums lining-nums;
    }
    .flr-stat__delta {
      font-variant-numeric: tabular-nums lining-nums;
      display: inline-flex;
      align-items: baseline;
      gap: 4px;
      font-size: 12px;
    }
    .flr-stat__delta-icon {
      display: inline-flex;
      align-self: center;
    }
    .flr-stat__delta-label {
      font-size: 12px;
      color: var(--color-fg-3, var(--color-ink-3, #64748b));
    }
  `,
})
export class StatComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly delta = input<string | null>(null);
  readonly deltaType = input<StatDelta>('flat');
  readonly deltaLabel = input<string | null>(null);
  readonly accent = input<string | null>(null);

  protected readonly deltaColor = computed(() => {
    switch (this.deltaType()) {
      case 'up':
        return (
          this.accent() ??
          'var(--color-accent, var(--accent, var(--color-ferrlabs-slate, #1e293b)))'
        );
      case 'down':
        return 'var(--color-danger-text, #dc2626)';
      default:
        return 'var(--color-fg-3, var(--color-ink-3, #64748b))';
    }
  });

  protected readonly deltaIcon = computed(() => {
    switch (this.deltaType()) {
      case 'up':
        return GLYPHS_16.arrowUp;
      case 'down':
        return GLYPHS_16.arrowDown;
      default:
        return GLYPHS_16.minus;
    }
  });
}
