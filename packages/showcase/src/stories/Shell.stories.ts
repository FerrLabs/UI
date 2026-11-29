import {
  AppRailComponent,
  AppSwitcherComponent,
  AvatarComponent,
  ButtonComponent,
  DEFAULT_APPS,
  LogoMarkComponent,
  ProjectSwitcherComponent,
  ShellComponent,
  UserMenuComponent,
  entitledApps,
  type ProjectSwitcherItem,
} from '@ferrlabs/ui-ng';
import { icons } from '@ferrlabs/ui-foundation/icons';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const ORGS: readonly ProjectSwitcherItem[] = [
  { id: 'ferrlabs', label: 'FerrLabs', meta: 'ferrlabs' },
  { id: 'ace-studio', label: 'Ace Studio', meta: 'ace-studio' },
];

const USER_ITEMS = [
  { id: 'account', label: 'Account settings', href: '/account' },
  { id: 'sign-out', label: 'Sign out', danger: true, separatorAbove: true },
];

const SECTIONS = [
  {
    title: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', href: '/' },
      { id: 'agents', label: 'Agents', href: '/agents', badge: 12 },
      { id: 'runs', label: 'Runs', href: '/runs', badge: 3 },
    ],
  },
  {
    title: 'Settings',
    items: [
      { id: 'members', label: 'Members', href: '/members' },
      { id: 'billing', label: 'Billing', href: '/billing' },
      { id: 'delete', label: 'Delete workspace', href: '/danger', danger: true },
    ],
  },
];

const meta: Meta<ShellComponent> = {
  title: 'App chrome/Shell',
  component: ShellComponent,
  decorators: [
    moduleMetadata({
      imports: [
        ShellComponent,
        ButtonComponent,
        UserMenuComponent,
        AppRailComponent,
        AppSwitcherComponent,
        LogoMarkComponent,
        AvatarComponent,
        ProjectSwitcherComponent,
      ],
    }),
  ],
  args: {
    productName: 'FerrFleet',
    marketingHref: 'https://ferrfleet.com',
    sections: SECTIONS,
    currentPath: '/agents',
    breadcrumb: [{ label: 'Agents', href: '/agents' }, 'vault-rotator'],
    searchEnabled: true,
    collapsed: false,
  },
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    props: args,
    template: `
      <div style="height:560px">
        <flr-shell
          [productName]="productName" [marketingHref]="marketingHref" [sections]="sections"
          [currentPath]="currentPath" [breadcrumb]="breadcrumb" [searchEnabled]="searchEnabled"
        >
          <flr-button shell-actions size="sm">Run now</flr-button>
          <flr-user-menu shell-user name="Bryan Ferrando" email="bryan@ferrlabs.com" />
          <div style="padding:24px">
            <h2 style="margin:0 0 8px">vault-rotator</h2>
            <p style="margin:0; color:var(--color-fg-2)">Rotates FerrVault secrets nightly.</p>
          </div>
        </flr-shell>
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<ShellComponent>;

export const Default: Story = {};

export const NoSearch: Story = { args: { searchEnabled: false, breadcrumb: [] } };

export const UntrustedIconMarkup: Story = {
  args: {
    sections: [
      {
        title: 'Icons',
        items: [
          { id: 'svg', label: 'Allowed SVG', icon: icons.overview, href: '/svg' },
          { id: 'emoji', label: 'Emoji glyph', icon: '⌨', href: '/emoji' },
          {
            id: 'injection',
            label: 'Injection attempt',
            icon: '<img src=x onerror="window.__iconXss = true">',
            href: '/injection',
          },
        ],
      },
    ],
    currentPath: '/svg',
    breadcrumb: ['Icons'],
  },
};

export const LongContent: Story = {
  render: (args) => ({
    props: {
      ...args,
      rows: Array.from({ length: 60 }, (_, i) => i + 1),
      railItems: [
        { id: 'ferrfleet', label: 'FerrFleet', href: '#', accent: '#f59e0b', product: 'ferrfleet' },
        { id: 'ferrvault', label: 'FerrVault', href: '#', accent: '#10b981', product: 'ferrvault' },
      ],
    },
    template: `
      <flr-shell
        [productName]="productName" [marketingHref]="marketingHref" [sections]="sections"
        [currentPath]="currentPath" [breadcrumb]="breadcrumb" [searchEnabled]="searchEnabled"
      >
        <flr-app-rail shell-rail [items]="railItems" current="ferrfleet">
          <flr-logo-mark rail-top product="ferrlabs" accent="#ffffff" [size]="26" />
          <flr-avatar rail-user name="Ada Doe" [size]="32" />
        </flr-app-rail>
        <div style="padding:24px">
          @for (row of rows; track row) {
            <p style="margin:0 0 12px">Run #{{ row }} — rotated 4 secrets, 1.2s</p>
          }
        </div>
      </flr-shell>`,
  }),
};

export const FullBleedTable: Story = {
  render: (args) => ({
    props: { ...args, rows: Array.from({ length: 60 }, (_, i) => i + 1) },
    template: `
      <flr-shell
        [productName]="productName" [marketingHref]="marketingHref" [sections]="sections"
        [currentPath]="currentPath" [breadcrumb]="breadcrumb" [searchEnabled]="searchEnabled"
      >
        <table class="full-bleed" style="width:100%; border-collapse:collapse">
          <tbody>
            @for (row of rows; track row) {
              <tr style="border-bottom:1px solid var(--color-rule)">
                <td style="padding:14px 28px">Run #{{ row }}</td>
              </tr>
            }
          </tbody>
        </table>
      </flr-shell>`,
  }),
  play: async ({ canvasElement }) => {
    const main = canvasElement.querySelector<HTMLElement>('.flr-shell__main');
    const table = canvasElement.querySelector<HTMLElement>('.full-bleed');
    if (!main || !table) throw new Error('shell main or table not found');
    main.scrollTop = main.scrollHeight;
    await waitFor(() => {
      const gap = main.getBoundingClientRect().bottom - table.getBoundingClientRect().bottom;
      expect(gap).toBeGreaterThanOrEqual(32);
    });
  },
};

export const AbsoluteDescendantStaysInMain: Story = {
  render: (args) => ({
    props: args,
    template: `
      <flr-shell
        [productName]="productName" [marketingHref]="marketingHref" [sections]="sections"
        [currentPath]="currentPath" [breadcrumb]="breadcrumb" [searchEnabled]="searchEnabled"
      >
        <span class="far-below" style="position:absolute; top:5000px; left:0; width:1px; height:1px">hidden</span>
        <div style="padding:24px">Content</div>
      </flr-shell>`,
  }),
  play: async ({ canvasElement }) => {
    const farBelow = canvasElement.querySelector<HTMLElement>('.far-below');
    if (!farBelow) throw new Error('absolute element not found');
    await waitFor(() => {
      expect(farBelow.offsetParent?.classList.contains('flr-shell__main')).toBe(true);
      expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
    });
  },
};

export const Merged: Story = {
  render: (args) => ({
    props: {
      ...args,
      apps: entitledApps(
        DEFAULT_APPS,
        [
          { product: 'ferrgrowth', tier: 'team', status: 'active' },
          { product: 'ferrfleet', tier: 'pro', status: 'active' },
        ],
        'ferrfleet',
      ),
      orgs: ORGS,
      currentOrg: ORGS[0],
      userItems: USER_ITEMS,
    },
    template: `
      <flr-shell
        [productName]="productName" [marketingHref]="marketingHref" [sections]="sections"
        [currentPath]="currentPath" [breadcrumb]="breadcrumb" [searchEnabled]="searchEnabled"
        [(collapsed)]="collapsed"
      >
        <flr-app-switcher shell-switcher [items]="apps" current="ferrfleet">
          <a switcher-footer href="/products">Manage subscriptions</a>
        </flr-app-switcher>
        <flr-project-switcher
          shell-brand
          variant="brand"
          title="Switch org"
          searchPlaceholder="Search orgs…"
          [current]="currentOrg"
          [items]="orgs"
        />
        <flr-user-menu shell-user name="Ada Doe" email="ada@ferrlabs.com" [items]="userItems" />
        <flr-button shell-actions size="sm">Run now</flr-button>
        <div style="padding:24px">
          <h2 style="margin:0 0 8px">vault-rotator</h2>
          <p style="margin:0; color:var(--color-fg-2)">Rotates FerrVault secrets nightly.</p>
        </div>
      </flr-shell>`,
  }),
};

export const DarkAccentStaysVisible: Story = {
  render: (args) => ({
    props: {
      ...args,
      sections: [
        {
          title: 'Organization',
          items: [
            { id: 'sso', label: 'SSO / SAML', href: '/sso', icon: icons.sso },
            { id: 'domains', label: 'Domains', href: '/domains', icon: icons.domains },
          ],
        },
      ],
      apps: entitledApps(DEFAULT_APPS, [], 'ferrlabs'),
    },
    template: `
      <flr-shell [sections]="sections" currentPath="/sso" accent="#1e293b">
        <flr-app-switcher shell-switcher [items]="apps" current="ferrlabs" />
        <div style="padding:24px">SSO</div>
      </flr-shell>`,
  }),
  play: async ({ canvasElement }) => {
    const icon = canvasElement.querySelector<HTMLElement>(
      '.flr-sb-item--active .flr-sb-item__icon',
    );
    if (!icon) throw new Error('active nav icon not found');
    await expect(getComputedStyle(icon).color).toBe('rgb(255, 255, 255)');
  },
};

export const MergedOrgSwitcherOpen: Story = {
  ...Merged,
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLButtonElement>('flr-project-switcher button');
    if (!trigger) throw new Error('org switcher trigger not found');
    trigger.click();
  },
};

export const UserInTheRail: Story = {
  ...Merged,
  play: async ({ canvasElement }) => {
    const rail = canvasElement.querySelector('flr-sidebar');
    const topbar = canvasElement.querySelector('.flr-shell__topbar');
    if (!rail || !topbar) throw new Error('rail or topbar not found');
    await expect(rail.querySelector('flr-user-menu')).not.toBeNull();
    await expect(topbar.querySelector('flr-user-menu')).toBeNull();
    await expect(rail.textContent).toContain('ada@ferrlabs.com');
  },
};

export const UserMenuOpensUpward: Story = {
  ...Merged,
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLButtonElement>('flr-user-menu button');
    if (!trigger) throw new Error('user menu trigger not found');
    trigger.click();
    await waitFor(() => {
      const panel = document.querySelector<HTMLElement>('.flr-menu__panel');
      if (!panel) throw new Error('menu panel not open');
      expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        trigger.getBoundingClientRect().top,
      );
    });
  },
};

export const CollapsedRailShowsOnlyTheAvatar: Story = {
  ...Merged,
  args: { collapsed: true },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Ada Doe' });
    await expect(trigger.closest('flr-user-menu')).not.toBeNull();
    await expect(trigger.textContent).not.toContain('ada@ferrlabs.com');
  },
};

export const CollapsedRailKeepsTheOrgReadable: Story = {
  ...Merged,
  args: { collapsed: true },
  play: async ({ canvasElement }) => {
    const org = canvasElement.querySelector<HTMLButtonElement>('flr-project-switcher button');
    const app = canvasElement.querySelector<HTMLButtonElement>('flr-app-switcher button');
    if (!org || !app) throw new Error('rail switchers not found');
    await expect(org.getAttribute('aria-label')).toBe('FerrLabs');
    const label = org.querySelector<HTMLElement>('.flr-ps__brand-text');
    const monogram = org.querySelector<HTMLElement>('.flr-ps__monogram');
    if (!label || !monogram) throw new Error('org label or monogram not found');
    await waitFor(() => {
      expect(label.getBoundingClientRect().width).toBe(0);
      expect(getComputedStyle(label).opacity).toBe('0');
    });
    await expect(label.getAttribute('aria-hidden')).toBe('true');
    await expect(monogram.textContent?.trim()).toBe('F');
    const caption = app.querySelector<HTMLElement>('.flr-as__caption');
    if (!caption) throw new Error('app switcher caption not found');
    await waitFor(() => {
      expect(caption.getBoundingClientRect().width).toBe(0);
      expect(getComputedStyle(caption.closest('.flr-as__text') as HTMLElement).opacity).toBe('0');
    });
    await expect(caption.closest('.flr-as__text')?.getAttribute('aria-hidden')).toBe('true');
    await expect(app.getAttribute('aria-label')).toBe('Switch app, FerrFleet');
  },
};

export const CollapsedRailSwitchersFillTheRail: Story = {
  ...CollapsedRailKeepsTheOrgReadable,
  play: async ({ canvasElement }) => {
    const app = canvasElement.querySelector<HTMLElement>('flr-app-switcher .flr-as__trigger');
    const mark = canvasElement.querySelector<HTMLElement>('flr-app-switcher .flr-as__mark');
    const org = canvasElement.querySelector<HTMLElement>('flr-project-switcher .flr-ps__brand');
    const monogram = canvasElement.querySelector<HTMLElement>(
      'flr-project-switcher .flr-ps__monogram',
    );
    if (!app || !mark || !org || !monogram) throw new Error('collapsed switchers not found');
    await waitFor(() => {
      expect(getComputedStyle(app).borderTopWidth).toBe('0px');
      expect(getComputedStyle(app).backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(
        Math.abs(mark.getBoundingClientRect().width - app.getBoundingClientRect().width),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(monogram.getBoundingClientRect().width - (org.getBoundingClientRect().width - 16)),
      ).toBeLessThanOrEqual(1);
    });
  },
};

export const CollapsedRailOrgSwitcherOpensBesideTheRail: Story = {
  ...CollapsedRailKeepsTheOrgReadable,
  play: async ({ canvasElement }) => {
    const org = canvasElement.querySelector<HTMLButtonElement>('flr-project-switcher button');
    const rail = canvasElement.querySelector<HTMLElement>('flr-sidebar aside');
    if (!org || !rail) throw new Error('org switcher or rail not found');
    org.click();
    await waitFor(() => {
      const panel = canvasElement.querySelector<HTMLElement>('.flr-ps__panel');
      if (!panel) throw new Error('org panel not open');
      const box = panel.getBoundingClientRect();
      expect(box.left).toBeGreaterThanOrEqual(rail.getBoundingClientRect().right);
      expect(box.width).toBeGreaterThanOrEqual(240);
    });
  },
};

function drawerParts(canvasElement: HTMLElement) {
  const toggle = within(canvasElement).getByRole('button', { name: 'Open navigation' });
  const panel = canvasElement.querySelector<HTMLElement>('.flr-sb');
  const body = canvasElement.querySelector<HTMLElement>('.flr-shell__body');
  if (!panel || !body) throw new Error('sidebar or shell body not found');
  return { toggle, panel, body };
}

async function openDrawer(canvasElement: HTMLElement) {
  const parts = drawerParts(canvasElement);
  await userEvent.click(parts.toggle);
  await waitFor(() => expect(parts.panel.getBoundingClientRect().left).toBe(0));
  return parts;
}

async function expectDrawerClosed({ toggle, panel, body }: ReturnType<typeof drawerParts>) {
  await waitFor(() => expect(getComputedStyle(panel).visibility).toBe('hidden'));
  await expect(body.hasAttribute('inert')).toBe(false);
  await expect(document.activeElement).toBe(toggle);
  await expect(toggle.getAttribute('aria-expanded')).toBe('false');
}

export const NarrowViewport: Story = {
  ...Merged,
  globals: { viewport: { value: 'phone', isRotated: false } },
  play: async ({ canvasElement }) => {
    const { toggle, panel } = drawerParts(canvasElement);
    await expect(toggle).toBeVisible();
    await expect(getComputedStyle(panel).visibility).toBe('hidden');
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const NarrowViewportDrawerOpen: Story = {
  ...NarrowViewport,
  play: async ({ canvasElement }) => {
    const { toggle, panel, body } = await openDrawer(canvasElement);
    await expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Navigation' });
    await expect(panel.contains(dialog)).toBe(true);
    await expect(dialog.getAttribute('aria-modal')).toBe('true');
    await expect(toggle.getAttribute('aria-controls')).toBe(dialog.id);
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await expect(body.hasAttribute('inert')).toBe(true);
    await expect(
      within(canvasElement).getByRole('button', { name: 'Close navigation' }),
    ).toBeVisible();
  },
};

export const NarrowViewportTabStaysInTheDrawer: Story = {
  ...NarrowViewport,
  play: async ({ canvasElement }) => {
    const { panel } = await openDrawer(canvasElement);
    const first = within(panel).getByRole('button', { name: /Switch app/i });
    const close = within(panel).getByRole('button', { name: 'Close navigation' });
    close.focus();
    await userEvent.tab();
    await expect(document.activeElement).toBe(first);
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(close);
  },
};

export const NarrowViewportDrawerLocksPageScroll: Story = {
  ...NarrowViewport,
  render: (args) => ({
    props: args,
    template: `
      <flr-shell [sections]="sections" [currentPath]="currentPath">
        <div style="padding:24px">vault-rotator</div>
      </flr-shell>
      <div style="height:200vh"></div>`,
  }),
  play: async ({ canvasElement }) => {
    const root = document.documentElement;
    await expect(root.scrollHeight).toBeGreaterThan(window.innerHeight);
    const parts = await openDrawer(canvasElement);
    await expect(getComputedStyle(root).position).toBe('fixed');
    await userEvent.keyboard('{Escape}');
    await expectDrawerClosed(parts);
    await expect(getComputedStyle(root).position).not.toBe('fixed');
  },
};

export const SmallPhoneDrawerReachesEveryControl: Story = {
  ...NarrowViewport,
  args: { collapsed: true },
  globals: { viewport: { value: 'phoneSmall', isRotated: false } },
  play: async ({ canvasElement }) => {
    const { panel } = await openDrawer(canvasElement);
    const drawer = within(panel);
    const controls = [
      ...drawer.getAllByRole('link'),
      drawer.getByRole('button', { name: /FerrLabs/ }),
      drawer.getByRole('button', { name: /Ada Doe/ }),
    ];
    await expect(drawer.getAllByRole('link').length).toBeGreaterThanOrEqual(6);
    for (const control of controls) {
      const box = control.getBoundingClientRect();
      await expect(box.width).toBeGreaterThan(0);
      await expect(box.left).toBeGreaterThanOrEqual(0);
      await expect(box.right).toBeLessThanOrEqual(window.innerWidth);
    }
    await expect(drawer.getByText('ada@ferrlabs.com')).toBeVisible();
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const NarrowViewportEscapeClosesTheDrawer: Story = {
  ...NarrowViewport,
  play: async ({ canvasElement }) => {
    const parts = await openDrawer(canvasElement);
    await userEvent.keyboard('{Escape}');
    await expectDrawerClosed(parts);
  },
};

export const NarrowViewportBackdropClosesTheDrawer: Story = {
  ...NarrowViewport,
  play: async ({ canvasElement }) => {
    const parts = await openDrawer(canvasElement);
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Close navigation' }));
    await expectDrawerClosed(parts);
  },
};

export const NarrowViewportNavigationClosesTheDrawer: Story = {
  ...NarrowViewport,
  play: async ({ canvasElement }) => {
    const parts = await openDrawer(canvasElement);
    await userEvent.click(within(parts.panel).getByRole('link', { name: /Runs/ }));
    await expectDrawerClosed(parts);
  },
};

export const NarrowViewportEscapeClosesTheOpenSwitcherFirst: Story = {
  ...NarrowViewport,
  play: async ({ canvasElement }) => {
    const { panel } = await openDrawer(canvasElement);
    const parts = drawerParts(canvasElement);
    const orgSwitcher = within(panel).getByRole('button', { name: /FerrLabs/ });
    await userEvent.click(orgSwitcher);
    await waitFor(() => expect(orgSwitcher.getAttribute('aria-expanded')).toBe('true'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(orgSwitcher.getAttribute('aria-expanded')).toBe('false'));
    await expect(getComputedStyle(panel).visibility).toBe('visible');
    await userEvent.keyboard('{Escape}');
    await expectDrawerClosed(parts);
  },
};
