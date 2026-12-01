import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import type { MultiSelectOption } from '../multi-select/multi-select.component';

export interface TreeSelectGroup {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly options: readonly MultiSelectOption[];
}

let nextId = 0;

@Component({
  selector: 'flr-tree-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TreeSelectComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flr-ts" [class.flr-ts--invalid]="invalid()">
      @if (searchable()) {
        <input
          class="flr-ts__search"
          type="search"
          [attr.aria-label]="searchLabel()"
          [placeholder]="searchPlaceholder()"
          [value]="query()"
          (input)="onQuery($event)"
        />
      }

      <div class="flr-ts__tree" role="group" [attr.aria-label]="label()">
        @for (g of visible(); track g.id) {
          <div class="flr-ts__group" role="group" [attr.aria-labelledby]="idBase + '-h-' + g.id">
            <div class="flr-ts__grouprow">
              <input
                type="checkbox"
                class="flr-ts__box"
                [attr.aria-label]="selectAllText()(g.label)"
                [checked]="groupState(g) === 'all'"
                [indeterminate]="groupState(g) === 'some'"
                [disabled]="disabled()"
                (change)="toggleGroup(g)"
              />
              <button
                type="button"
                class="flr-ts__toggle"
                [id]="idBase + '-h-' + g.id"
                [attr.aria-expanded]="isOpen(g.id)"
                [attr.aria-controls]="idBase + '-l-' + g.id"
                (click)="toggleOpen(g.id)"
              >
                <span class="flr-ts__chev" [class.flr-ts__chev--open]="isOpen(g.id)">›</span>
                <span class="flr-ts__grouplabel">{{ g.label }}</span>
                <span class="flr-ts__groupmeta">
                  {{ selectedIn(g) }}/{{ g.options.length }}
                  @if (g.hint) {
                    · {{ g.hint }}
                  }
                </span>
              </button>
            </div>

            @if (isOpen(g.id)) {
              <div class="flr-ts__leaves" [id]="idBase + '-l-' + g.id">
                @for (o of g.options; track o.id) {
                  <label class="flr-ts__row" [class.flr-ts__row--on]="isSelected(o.id)">
                    <input
                      type="checkbox"
                      class="flr-ts__box"
                      [checked]="isSelected(o.id)"
                      [disabled]="disabled()"
                      (change)="toggle(o.id)"
                    />
                    <span class="flr-ts__text">
                      <span class="flr-ts__label">{{ o.label }}</span>
                      @if (o.hint) {
                        <span class="flr-ts__hint">{{ o.hint }}</span>
                      }
                    </span>
                  </label>
                }
              </div>
            }
          </div>
        }

        @if (visible().length === 0) {
          <p class="flr-ts__empty">
            {{ groups().length === 0 ? emptyText() : noMatchText() }}
          </p>
        }
      </div>

      <div class="flr-ts__foot">
        <span class="flr-ts__count">{{ countText() }}</span>
        @if (selectedCount() > 0 && !disabled()) {
          <button type="button" class="flr-ts__clear" (click)="clear()">{{ clearText() }}</button>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .flr-ts {
      --flr-ts-font: var(--flr-font-sans, var(--font-sans, 'Fraunces', Georgia, ui-serif, serif));
      --flr-ts-accent: var(--flr-accent, var(--color-accent, var(--color-ink, #1e293b)));
      border: 1px solid var(--flr-rule, var(--color-rule, #e2e8f0));
      border-radius: var(--radius-card, 16px);
      corner-shape: var(--corner-shape, round);
      overflow: hidden;
      background: var(--flr-bg, var(--color-card, #fff));
    }
    .flr-ts--invalid {
      border-color: var(--color-danger, #dc2626);
    }
    .flr-ts__search {
      width: 100%;
      box-sizing: border-box;
      border: 0;
      border-bottom: 1px solid var(--flr-rule, var(--color-rule, #e2e8f0));
      padding: 8px 12px;
      font: 400 13px/1.4 var(--flr-ts-font);
      color: inherit;
      background: transparent;
    }
    .flr-ts__search::placeholder {
      color: var(--color-ink-3, #5d6b80);
      opacity: 1;
    }
    .flr-ts__search:focus {
      outline: none;
      border-bottom-color: var(--flr-ts-accent);
    }
    .flr-ts__tree {
      max-height: 320px;
      overflow-y: auto;
    }
    .flr-ts__group + .flr-ts__group {
      border-top: 1px solid var(--flr-rule, var(--color-rule, #e2e8f0));
    }
    .flr-ts__grouprow {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
    }
    .flr-ts__toggle {
      display: flex;
      align-items: baseline;
      gap: 8px;
      flex: 1;
      min-width: 0;
      border: 0;
      background: transparent;
      color: inherit;
      cursor: pointer;
      padding: 0;
      text-align: left;
      font: 500 13px/1.4 var(--flr-ts-font);
    }
    .flr-ts__chev {
      display: inline-block;
      transition: transform 0.12s ease;
      opacity: 0.55;
    }
    .flr-ts__chev--open {
      transform: rotate(90deg);
    }
    .flr-ts__grouplabel {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .flr-ts__groupmeta {
      font-size: 12px;
      color: var(--color-ink-3, #5d6b80);
      white-space: nowrap;
    }
    .flr-ts__leaves {
      padding-bottom: 4px;
    }
    .flr-ts__row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 6px 12px 6px 36px;
      cursor: pointer;
      font: 400 13px/1.4 var(--flr-ts-font);
    }
    .flr-ts__row:hover {
      background: color-mix(in oklab, currentColor 5%, transparent);
    }
    .flr-ts__row--on {
      background: color-mix(in oklab, var(--flr-ts-accent) 8%, transparent);
    }
    .flr-ts__box {
      accent-color: var(--flr-ts-accent);
      width: 16px;
      height: 16px;
      margin: 0;
      flex-shrink: 0;
    }
    .flr-ts__row .flr-ts__box {
      margin-top: 1px;
    }
    .flr-ts__text {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .flr-ts__label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .flr-ts__hint {
      font-size: 12px;
      color: var(--color-ink-3, #5d6b80);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .flr-ts__empty {
      margin: 0;
      padding: 14px 12px;
      font: 400 13px/1.4 var(--flr-ts-font);
      opacity: 0.6;
    }
    .flr-ts__foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-top: 1px solid var(--flr-rule, var(--color-rule, #e2e8f0));
      font: 400 12px/1 var(--flr-ts-font);
      opacity: 0.75;
    }
    .flr-ts__clear {
      border: 0;
      background: transparent;
      color: inherit;
      cursor: pointer;
      font: inherit;
      text-decoration: underline;
      padding: 0;
    }
  `,
})
export class TreeSelectComponent implements ControlValueAccessor {
  readonly groups = input.required<readonly TreeSelectGroup[]>();
  readonly label = input<string>('Options');
  readonly searchable = input<boolean>(true);
  readonly searchPlaceholder = input<string>('Filter…');
  readonly searchLabel = input<string>('Filter options');
  readonly startExpanded = input<boolean>(false);
  readonly emptyText = input<string>('Nothing to choose from.');
  readonly noMatchText = input<string>('No match.');
  readonly invalid = input<boolean>(false);
  readonly selectAllText = input<(groupLabel: string) => string>((g) => `Select all in ${g}`);
  readonly selectedText = input<(count: number) => string>((count) => `${count} selected`);
  readonly clearText = input<string>('Clear');

  protected readonly idBase = `flr-ts-${nextId++}`;

  protected readonly query = signal('');
  protected readonly disabled = signal(false);
  private readonly selected = signal<ReadonlySet<string>>(new Set());
  private readonly flipped = signal<ReadonlySet<string>>(new Set());

  protected readonly visible = computed<readonly TreeSelectGroup[]>(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.groups();
    const hit = (text: string | undefined) => text?.toLowerCase().includes(q) ?? false;
    return this.groups()
      .map((g) => {
        if (hit(g.label) || hit(g.hint)) return g;
        return { ...g, options: g.options.filter((o) => hit(o.label) || hit(o.hint)) };
      })
      .filter((g) => g.options.length > 0);
  });

  protected readonly selectedCount = computed(() => this.selected().size);
  protected readonly countText = computed(() => this.selectedText()(this.selectedCount()));

  private onChange: (value: string[]) => void = () => {};
  private onTouched: () => void = () => {};

  protected isSelected(id: string): boolean {
    return this.selected().has(id);
  }

  protected isOpen(groupId: string): boolean {
    if (this.query().trim()) return true;
    return this.flipped().has(groupId) !== this.startExpanded();
  }

  protected toggleOpen(groupId: string): void {
    this.flipped.update((set) => {
      const next = new Set(set);
      if (!next.delete(groupId)) next.add(groupId);
      return next;
    });
  }

  protected selectedIn(group: TreeSelectGroup): number {
    return group.options.reduce((n, o) => n + (this.selected().has(o.id) ? 1 : 0), 0);
  }

  protected groupState(group: TreeSelectGroup): 'none' | 'some' | 'all' {
    const n = this.selectedIn(group);
    if (n === 0) return 'none';
    return n === group.options.length ? 'all' : 'some';
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected toggle(id: string): void {
    if (this.disabled()) return;
    this.selected.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
    this.emit();
  }

  protected toggleGroup(group: TreeSelectGroup): void {
    if (this.disabled()) return;
    const turningOn = this.groupState(group) !== 'all';
    this.selected.update((set) => {
      const next = new Set(set);
      for (const o of group.options) {
        if (turningOn) next.add(o.id);
        else next.delete(o.id);
      }
      return next;
    });
    this.emit();
  }

  protected clear(): void {
    if (this.disabled()) return;
    this.selected.set(new Set());
    this.emit();
  }

  private emit(): void {
    this.onChange([...this.selected()]);
    this.onTouched();
  }

  writeValue(value: readonly string[] | null): void {
    this.selected.set(new Set(value ?? []));
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
