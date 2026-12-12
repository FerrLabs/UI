import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type InputSize = 'sm' | 'md' | 'lg';
export type InputVariant = 'outlined' | 'quiet';

const SIZE: Record<InputSize, { height: string; fontSize: string; padding: string }> = {
  sm: { height: 'calc(var(--control-height, 40px) - 8px)', fontSize: '12px', padding: '0 10px' },
  md: { height: 'var(--control-height, 40px)', fontSize: '14px', padding: '0 12px' },
  lg: { height: 'calc(var(--control-height, 40px) + 8px)', fontSize: '16px', padding: '0 14px' },
};

const ERROR = 'var(--color-danger, #dc2626)';

@Component({
  selector: 'flr-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputComponent), multi: true },
  ],
  template: `
    <input
      class="flr-input"
      [class.flr-input--quiet]="quiet()"
      [type]="type()"
      [value]="value()"
      [attr.placeholder]="placeholder()"
      [attr.name]="name()"
      [attr.autocomplete]="autocomplete()"
      [attr.inputmode]="inputMode()"
      [attr.id]="inputId()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="invalid() || null"
      [readOnly]="readonly()"
      [required]="required()"
      [disabled]="disabled()"
      [style]="styles()"
      (input)="handleInput($event)"
      (focus)="focused.set(true)"
      (blur)="handleBlur()"
    />
  `,
  styles: `
    :host {
      display: contents;
    }
    .flr-input {
      width: 100%;
      box-sizing: border-box;
      font-family: var(--font-sans, 'Fraunces', Georgia, ui-serif, serif);
      line-height: 1.4;
      color: var(--color-ink, #1e293b);
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      outline: none;
      transition:
        border-color 140ms,
        box-shadow 140ms;
    }
    .flr-input::placeholder {
      color: var(--color-ink-3, #5d6b80);
      opacity: 1;
    }
    .flr-input--quiet {
      --flr-input-tint: var(
        --color-control-tint,
        color-mix(in oklab, var(--color-ink, #1e293b) 7%, transparent)
      );
      border-radius: var(--radius-card, 16px);
      background-color: transparent;
      transition:
        border-color 140ms,
        box-shadow 140ms,
        background-color 120ms ease-out;
    }
    @media (hover: hover) {
      .flr-input--quiet:hover:not(:disabled):not([readonly]) {
        background-color: var(--flr-input-tint);
      }
    }
    @media (hover: none) {
      .flr-input--quiet:not(:disabled):not([readonly]) {
        background-color: var(--flr-input-tint);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .flr-input--quiet {
        transition: none;
      }
    }
  `,
})
export class InputComponent implements ControlValueAccessor {
  readonly invalid = input(false);
  readonly size = input<InputSize>('md');
  readonly variant = input<InputVariant>('outlined');
  readonly type = input('text');
  readonly placeholder = input<string | null>(null);
  readonly name = input<string | null>(null);
  readonly autocomplete = input<string | null>(null);
  readonly inputMode = input<string | null>(null, { alias: 'inputmode' });
  readonly readonly = input(false);
  readonly required = input(false);
  readonly inputId = input<string | null>(null, { alias: 'id' });
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly describedBy = input<string | null>(null, { alias: 'aria-describedby' });

  protected readonly value = signal('');
  protected readonly disabled = signal(false);
  protected readonly focused = signal(false);

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  protected readonly quiet = computed(() => this.variant() === 'quiet');

  protected readonly styles = computed<Record<string, string | null>>(() => {
    const dim = SIZE[this.size()];
    let border: string;
    if (this.invalid()) border = ERROR;
    else if (this.focused()) border = 'var(--color-accent, var(--color-ink, #1e293b))';
    else if (this.quiet()) border = 'transparent';
    else border = 'var(--color-rule-strong, rgba(30, 41, 59, 0.28))';
    const ring = this.invalid()
      ? 'color-mix(in oklab, var(--color-danger, #dc2626) 25%, transparent)'
      : 'color-mix(in oklab, var(--color-accent, var(--color-ink, #1e293b)) 30%, transparent)';
    return {
      height: dim.height,
      padding: dim.padding,
      'font-size': dim.fontSize,
      background: this.surface(),
      border: `1px solid ${border}`,
      'box-shadow': this.focused() ? `0 0 0 3px ${ring}` : null,
      cursor: this.disabled() ? 'not-allowed' : 'text',
      opacity: this.disabled() ? '0.65' : '1',
    };
  });

  private surface(): string | null {
    if (this.quiet()) return null;
    return this.disabled() ? 'var(--color-paper-2, #f1f5f9)' : 'var(--color-card, #ffffff)';
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected handleInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.value.set(value);
    this.onChange(value);
  }

  protected handleBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }
}
