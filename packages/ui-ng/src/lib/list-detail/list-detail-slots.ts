import { Directive, TemplateRef, inject } from '@angular/core';

@Directive({ selector: 'ng-template[flrListDetailPanel]' })
export class ListDetailPanelDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Directive({ selector: 'ng-template[flrListDetailHeader]' })
export class ListDetailHeaderDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Directive({ selector: 'ng-template[flrListDetailPlaceholder]' })
export class ListDetailPlaceholderDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
