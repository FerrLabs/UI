import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
} from '@angular/core';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { ToastService, ToastVariant } from './toast.service';
import { leaveTopLayer, raiseToTopLayer, TOAST_CONTAINER_SELECTOR } from './top-layer';

const ICON: Record<ToastVariant, string> = {
  info: GLYPHS_16.info,
  success: GLYPHS_16.check,
  warning: GLYPHS_16.incidents,
  error: GLYPHS_16.close,
};

@Component({
  selector: TOAST_CONTAINER_SELECTOR,
  host: { popover: 'manual' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconMarkupDirective],
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.css',
})
export class ToastContainerComponent {
  private readonly service = inject(ToastService);

  protected readonly toasts = this.service.toasts;
  protected readonly closeIcon = GLYPHS_16.close;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const doc = inject(DOCUMENT);
    effect(() => (this.toasts().length ? raiseToTopLayer(host) : leaveTopLayer(host)));
    const stayAbove = (event: Event) => {
      const opened = (event as ToggleEvent).newState === 'open' && event.target !== host;
      if (opened && this.toasts().length) raiseToTopLayer(host);
    };
    doc.addEventListener('toggle', stayAbove, true);
    inject(DestroyRef).onDestroy(() => doc.removeEventListener('toggle', stayAbove, true));
  }

  protected icon(variant: ToastVariant): string {
    return ICON[variant];
  }

  private returnFocus: HTMLElement | null = null;

  protected dismiss(event: Event, id: string): void {
    this.service.dismiss(id);
    this.restoreFocus(event);
  }

  protected runAction(event: Event, id: string): void {
    this.service.runAction(id);
    this.restoreFocus(event);
  }

  protected pause(id: string): void {
    this.service.pause(id);
  }

  protected onFocusIn(event: FocusEvent, id: string): void {
    const from = event.relatedTarget;
    const region = (event.currentTarget as HTMLElement).parentElement;
    if (from instanceof HTMLElement && !region?.contains(from)) this.returnFocus = from;
    this.service.pause(id);
  }

  protected resumeWhenIdle(event: MouseEvent | FocusEvent, id: string): void {
    const toast = event.currentTarget as HTMLElement;
    const focusTarget = event.type === 'focusout' ? event.relatedTarget : document.activeElement;
    const focused = focusTarget instanceof Node && toast.contains(focusTarget);
    if (!focused && !toast.matches(':hover')) this.service.resume(id);
  }

  private restoreFocus(event: Event): void {
    const toast = (event.currentTarget as HTMLElement).closest('.flr-toast');
    if (toast?.contains(document.activeElement) && this.returnFocus?.isConnected) {
      this.returnFocus.focus();
    }
  }
}
