import {
  brandApps,
  BrandDropdownComponent,
  LogoMarkComponent,
  ProjectSwitcherComponent,
  SiteSwitcherComponent,
  ToastContainerComponent,
  ToastService,
  type ProjectSwitcherItem,
} from '@ferrlabs/ui-ng';
import { icons } from '@ferrlabs/ui-foundation/icons';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const PROJECTS = [
  { id: 'cloud', label: 'FerrLabs Cloud', meta: '12 agents' },
  { id: 'games', label: 'FerrGames', meta: '4 agents' },
  { id: 'infra', label: 'Infra', meta: '2 agents' },
];

const SITES = [
  { id: 'prod', label: 'ferrlabs.com', meta: 'Production' },
  { id: 'staging', label: 'staging.ferrlabs.com', meta: 'Staging' },
  { id: 'preview', label: 'preview.ferrlabs.com', meta: 'Preview' },
];

const meta: Meta = {
  title: 'App chrome/Switchers',
  decorators: [
    moduleMetadata({
      imports: [
        ProjectSwitcherComponent,
        SiteSwitcherComponent,
        BrandDropdownComponent,
        LogoMarkComponent,
      ],
    }),
  ],
};

export default meta;
type Story = StoryObj;

export const ProjectSwitcher: Story = {
  render: () => ({
    props: { items: PROJECTS, current: PROJECTS[0] },
    template: `
      <div style="padding:16px">
        <flr-project-switcher [items]="items" [current]="current" title="Switch project"
                              createLabel="New project" viewAllLabel="View all" />
      </div>`,
  }),
};

export const SiteSwitcher: Story = {
  render: () => ({
    props: { items: SITES },
    template: `
      <div style="padding:16px">
        <flr-site-switcher [items]="items" activeId="prod" createLabel="Add a site" />
      </div>`,
  }),
};

export const BrandDropdown: Story = {
  render: () => ({
    template: `
      <div style="padding:16px; background:var(--color-app-bg-2, var(--color-paper-2)); width:280px">
        <flr-brand-dropdown current="ferrfleet">
          <flr-logo-mark product="ferrfleet" accent="#f59e0b" [size]="24" />
          <span style="font-weight:700">FerrFleet</span>
        </flr-brand-dropdown>
      </div>`,
  }),
};

export const BrandDropdownCollapsed: Story = {
  render: () => ({
    template: `
      <div style="padding:16px; background:var(--color-app-bg-2, var(--color-paper-2)); width:72px">
        <flr-brand-dropdown current="ferrvault" [collapsed]="true">
          <flr-logo-mark product="ferrvault" accent="#10b981" [size]="24" />
        </flr-brand-dropdown>
      </div>`,
  }),
};

export const BrandDropdownInternal: Story = {
  render: () => ({
    props: {
      apps: brandApps({
        env: {
          apps: {
            ferrlabs: 'https://app.ferrlabs',
            ferrvault: 'https://app.ferrvault.ferrlabs',
            ferrtrack: 'https://app.ferrtrack.ferrlabs',
            ferrfleet: 'https://app.ferrfleet.ferrlabs',
            ferrmail: 'https://mail.ferrlabs',
            teams: 'https://teams.ferrlabs',
            admin: 'https://admin.ferrlabs',
            storybook: 'https://storybook.ferrlabs',
          },
        },
      }),
    },
    template: `
      <div style="padding:16px; background:var(--color-app-bg-2, var(--color-paper-2)); width:280px">
        <flr-brand-dropdown current="ferrvault" [apps]="apps">
          <flr-logo-mark product="ferrvault" accent="#10b981" [size]="24" />
          <span style="font-weight:700">FerrVault</span>
        </flr-brand-dropdown>
      </div>`,
  }),
};

const ICON_PROJECTS = [
  { id: 'svg', label: 'Allowed SVG', meta: 'library icon', icon: icons.overview },
  { id: 'emoji', label: 'Emoji glyph', meta: 'plain text', icon: '⌨' },
  {
    id: 'injection',
    label: 'Injection attempt',
    meta: 'rendered as text',
    icon: '<img src=x onerror="window.__iconXss = true">',
  },
];

export const ProjectSwitcherIconMarkup: Story = {
  render: () => ({
    props: { items: ICON_PROJECTS, current: ICON_PROJECTS[0] },
    template: `
      <div style="padding:16px">
        <flr-project-switcher [items]="items" [current]="current" title="Switch project" />
      </div>`,
  }),
};

const ALL_ACCOUNTS: ProjectSwitcherItem = {
  id: 'all',
  label: 'All accounts',
  meta: '13 accounts',
  pinned: true,
};

const ACCOUNTS: readonly ProjectSwitcherItem[] = [
  'Work',
  'Personal',
  'Billing',
  'Support',
  'Newsletter',
  'Recruiting',
  'Press',
  'Legal',
  'Security',
  'Partners',
  'Events',
  'Archive',
  'A very long account name that has to truncate',
].map((label, index) => ({
  id: `account-${index + 1}`,
  label,
  meta: `${label.toLowerCase().replaceAll(' ', '.')}@example.com`,
}));

@Component({
  selector: 'flr-reorder-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProjectSwitcherComponent, ToastContainerComponent],
  template: `
    <div style="max-width:320px">
      <flr-project-switcher
        title="Switch account"
        searchPlaceholder="Search accounts…"
        createLabel="Add account"
        reorderable
        [items]="items()"
        [current]="current"
        (reorder)="save($event)"
      />
      <p data-testid="order" style="margin-top:12px; font-size:12px; color:var(--color-ink-2)">
        {{ labels() }}
      </p>
    </div>
    <flr-toast-container />
  `,
})
class ReorderDemoComponent {
  readonly failing = input(false);

  private readonly toasts = inject(ToastService);
  protected readonly current = ACCOUNTS[0];
  protected readonly order = signal(ACCOUNTS.map((account) => account.id));
  protected readonly items = computed(() => [
    ALL_ACCOUNTS,
    ...this.order().flatMap((id) => ACCOUNTS.filter((account) => account.id === id)),
  ]);
  protected readonly labels = computed(() =>
    this.items()
      .slice(1, 4)
      .map((item) => item.label)
      .join(', '),
  );

  protected save(ids: readonly string[], failing = this.failing()): void {
    const saved = this.order();
    this.order.set([...ids]);
    if (!failing) return;
    setTimeout(() => {
      this.order.set(saved);
      this.toasts.show({
        variant: 'error',
        message: 'The account order was not saved. Check your connection and try again.',
        duration: 60000,
        action: { label: 'Try again', run: () => this.save(ids, false) },
      });
    }, 150);
  }
}

const reorderDemo = () => ({
  moduleMetadata: { imports: [ReorderDemoComponent] },
  template: `<flr-reorder-demo />`,
});

export const ProjectSwitcherReorder: Story = {
  render: reorderDemo,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('button', { name: /Work/ }));
    const grip = await page.findByRole('button', { name: 'Reorder Work' });
    await waitFor(() =>
      expect(page.getByRole('textbox', { name: 'Switch account' })).toHaveFocus(),
    );
    grip.focus();
    await userEvent.keyboard(' {ArrowDown}{ArrowDown}');
    await waitFor(() =>
      expect(page.getByRole('status')).toHaveTextContent('Work, position 3 of 13.'),
    );
    await expect(canvas.getByTestId('order')).toHaveTextContent('Work, Personal, Billing');
    await userEvent.keyboard(' ');
    await waitFor(() =>
      expect(canvas.getByTestId('order')).toHaveTextContent('Personal, Billing, Work'),
    );
    await waitFor(() => expect(page.getByRole('button', { name: 'Reorder Work' })).toHaveFocus());
    await expect(page.getByRole('status')).toHaveTextContent('Work dropped at position 3 of 13.');
    await userEvent.keyboard(' {Home}{Escape}');
    await waitFor(() =>
      expect(page.getByRole('status')).toHaveTextContent(
        'Move cancelled. Work is back at position 3.',
      ),
    );
    await expect(canvas.getByTestId('order')).toHaveTextContent('Personal, Billing, Work');
    await expect(page.getByRole('textbox', { name: 'Switch account' })).toBeVisible();
  },
};

export const ProjectSwitcherReorderTouch: Story = {
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
  parameters: { emulate: { touch: true } },
  render: reorderDemo,
};

export const ProjectSwitcherReorderReducedMotion: Story = {
  parameters: { emulate: { reducedMotion: true } },
  render: reorderDemo,
};

export const ProjectSwitcherReorderSaveFails: Story = {
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
  render: () => ({
    moduleMetadata: { imports: [ReorderDemoComponent] },
    template: `<flr-reorder-demo [failing]="true" />`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    const page = within(doc.body);
    await userEvent.click(canvas.getByRole('button', { name: /Work/ }));
    const grip = await page.findByRole('button', { name: 'Reorder Work' });
    await waitFor(() =>
      expect(page.getByRole('textbox', { name: 'Switch account' })).toHaveFocus(),
    );
    grip.focus();
    await userEvent.keyboard(' {ArrowDown}');
    await waitFor(() =>
      expect(page.getByRole('status')).toHaveTextContent('Work, position 2 of 13.'),
    );
    await userEvent.keyboard(' ');
    const retry = await page.findByRole('button', { name: 'Try again' });
    await waitFor(() => expect(canvas.getByTestId('order')).toHaveTextContent('Work, Personal'));
    await waitFor(() => expect(page.getByRole('button', { name: 'Reorder Work' })).toHaveFocus());
    const toast = retry.closest('.flr-toast');
    const box = toast?.getBoundingClientRect();
    const panel = doc.querySelector('.flr-ps__panel')?.getBoundingClientRect();
    await expect(box && panel && box.top + 8 < panel.bottom && box.left + 8 < panel.right).toBe(
      true,
    );
    const covering = box && doc.elementFromPoint(box.left + 8, box.top + 8);
    await expect(toast?.contains(covering ?? null)).toBe(true);
    await userEvent.click(retry);
    await waitFor(() => expect(canvas.getByTestId('order')).toHaveTextContent('Personal, Work'));
    await expect(page.getByRole('textbox', { name: 'Switch account' })).toBeVisible();
  },
};
