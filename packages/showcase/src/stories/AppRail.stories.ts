import {
  AppRailComponent,
  AppRailSheetComponent,
  AppSwitcherComponent,
  AvatarComponent,
  LogoMarkComponent,
  ProjectSwitcherComponent,
  ShellComponent,
  type AppRailAction,
  type AppRailItem,
  type ProjectSwitcherItem,
} from '@ferrlabs/ui-ng';
import { icons } from '@ferrlabs/ui-foundation/icons';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';

const ITEMS: readonly AppRailItem[] = [
  { id: 'ferrflow', label: 'FerrFlow', href: '/flow', accent: '#e8733a' },
  { id: 'ferrvault', label: 'FerrVault', href: '/vault', accent: '#10b981' },
  { id: 'ferrtrack', label: 'FerrTrack', href: '/track', accent: '#6366f1' },
  { id: 'ferrgrowth', label: 'FerrGrowth', href: '/growth', accent: '#7c3aed' },
  { id: 'ferrfleet', label: 'FerrFleet', href: '/fleet', accent: '#f59e0b' },
  { id: 'ferrlens', label: 'FerrLens', href: '/lens', accent: '#14b8a6', locked: true },
];

const LAYERS_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 10 5-10 5L2 7Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg>';

const ACCOUNTS: readonly AppRailItem[] = [
  {
    id: 'all',
    label: 'All accounts',
    href: '/mail',
    accent: '#0ea5e9',
    icon: LAYERS_ICON,
    caption: 'One inbox for 4 accounts',
    badge: 23,
    badgeLabel: '23 unread',
  },
  {
    id: 'orchard',
    label: 'Orchard Studio',
    href: '/mail/orchard',
    accent: '#38bdf8',
    avatar: { initials: 'OS', color: '#38bdf8' },
    caption: 'hello@orchard-studio.example',
    badge: 12,
    badgeLabel: '12 unread',
  },
  {
    id: 'billing',
    label: 'Billing',
    href: '/mail/billing',
    accent: '#fbbf24',
    avatar: { initials: 'BI', color: '#fbbf24' },
    caption: 'billing@orchard-studio.example',
    badge: 3,
    badgeLabel: '3 unread',
    status: 'warning',
    statusLabel: 'Not connecting. Open to reconnect.',
  },
  {
    id: 'mara',
    label: 'Mara Lindqvist',
    href: '/mail/mara',
    accent: '#34d399',
    avatar: { initials: 'ML', color: '#34d399' },
    caption: 'mara@lindqvist.example',
    badge: 7,
    badgeLabel: '7 unread',
  },
  {
    id: 'tidewater',
    label: 'Tidewater support',
    href: '/mail/tidewater',
    accent: '#a78bfa',
    avatar: { initials: 'TS', color: '#a78bfa' },
    caption: 'support@tidewater-apps.example',
    badge: 1,
    badgeLabel: '1 unread',
  },
];

const ACCOUNT_ACTIONS: readonly AppRailAction[] = [
  { id: 'add', label: 'Add account', icon: icons.plus },
];

const FOLDERS = [
  {
    items: [
      { id: 'inbox', label: 'Inbox', href: '/inbox', badge: 23 },
      { id: 'flagged', label: 'Flagged', href: '/flagged', badge: 4 },
      { id: 'sent', label: 'Sent', href: '/sent' },
    ],
  },
];

const ORGS: readonly ProjectSwitcherItem[] = [
  { id: 'ferrlabs', label: 'FerrLabs', meta: 'ferrlabs' },
  { id: 'ace-studio', label: 'Ace Studio', meta: 'ace-studio' },
];

const SECTIONS = [
  {
    title: 'Workspace',
    items: [
      { id: 'issues', label: 'Issues', href: '/issues', badge: 12 },
      { id: 'cycles', label: 'Cycles', href: '/cycles' },
      { id: 'projects', label: 'Projects', href: '/projects' },
    ],
  },
];

const meta: Meta<AppRailComponent> = {
  title: 'App chrome/AppRail',
  component: AppRailComponent,
  decorators: [
    moduleMetadata({
      imports: [
        AppRailComponent,
        AppRailSheetComponent,
        AppSwitcherComponent,
        ShellComponent,
        LogoMarkComponent,
        AvatarComponent,
        ProjectSwitcherComponent,
      ],
    }),
  ],
  args: { items: ITEMS, current: 'ferrtrack' },
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<AppRailComponent>;

const SETTINGS_ICON = icons.settings.replace(
  '<svg ',
  '<svg width="16" height="16" aria-hidden="true" ',
);

const shell = (variant: string) => `
      <div style="height:640px">
        <flr-shell [sections]="sections" [currentPath]="currentPath" [breadcrumb]="['Issues']">
          <flr-app-rail shell-rail [items]="items" [current]="current">
            <flr-logo-mark rail-top product="ferrlabs" accent="#ffffff" [size]="26" />
            <button
              rail-utility
              type="button"
              aria-label="Settings"
              style="display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:none;border-radius:8px;background:transparent;color:rgba(255,255,255,.62);cursor:pointer"
            >
              ${SETTINGS_ICON}
            </button>
            <flr-avatar rail-user name="Ada Doe" [size]="32" />
          </flr-app-rail>
          <flr-project-switcher
            shell-brand
            ${variant}
            title="Switch org"
            searchPlaceholder="Search orgs…"
            [current]="currentOrg"
            [items]="orgs"
          />
          <div style="padding:32px">Page content</div>
        </flr-shell>
      </div>
    `;

export const Default: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="height:560px;display:flex">
        <flr-app-rail [items]="items" [current]="current">
          <flr-logo-mark rail-top product="ferrlabs" accent="#ffffff" [size]="26" />
        </flr-app-rail>
      </div>
    `,
  }),
};

export const InShell: Story = {
  render: (args) => ({
    props: { ...args, sections: SECTIONS, currentPath: '/issues', orgs: ORGS, currentOrg: ORGS[0] },
    template: shell('variant="brand"'),
  }),
};

export const BrandRowWithoutVariant: Story = {
  render: (args) => ({
    props: { ...args, sections: SECTIONS, currentPath: '/issues', orgs: ORGS, currentOrg: ORGS[0] },
    template: shell(''),
  }),
};

export const Accounts: Story = {
  args: { items: ACCOUNTS, current: 'all', ariaLabel: 'Mail accounts' },
  render: (args) => ({
    props: { ...args, actions: ACCOUNT_ACTIONS },
    template: `
      <div style="height:560px;display:flex">
        <flr-app-rail [items]="items" [actions]="actions" [current]="current" [ariaLabel]="ariaLabel">
          <flr-logo-mark rail-top product="ferrlabs" accent="#ffffff" [size]="26" />
          <flr-avatar rail-user name="Mara Lindqvist" [size]="32" />
        </flr-app-rail>
      </div>
    `,
  }),
};

export const AccountsInShell: Story = {
  args: { items: ACCOUNTS, current: 'all', ariaLabel: 'Mail accounts' },
  render: (args) => ({
    props: { ...args, actions: ACCOUNT_ACTIONS, sections: FOLDERS, currentPath: '/inbox' },
    template: `
      <div style="height:640px">
        <flr-shell [sections]="sections" [currentPath]="currentPath" [hideRailOnNarrow]="true">
          <flr-app-rail shell-rail [items]="items" [actions]="actions" [current]="current" [ariaLabel]="ariaLabel">
            <flr-logo-mark rail-top product="ferrlabs" accent="#ffffff" [size]="26" />
            <flr-avatar rail-user name="Mara Lindqvist" [size]="32" />
          </flr-app-rail>
          <flr-app-rail-sheet
            shell-breadcrumb-lead
            title="Accounts"
            [items]="items"
            [actions]="actions"
            [current]="current"
          />
          <div style="padding:32px">Page content</div>
        </flr-shell>
      </div>
    `,
  }),
};

export const AccountsWithAppSwitcher: Story = {
  args: { items: ACCOUNTS, current: 'all', ariaLabel: 'Mail accounts' },
  render: (args) => ({
    props: {
      ...args,
      actions: ACCOUNT_ACTIONS,
      sections: FOLDERS,
      currentPath: '/inbox',
      apps: ITEMS,
    },
    template: `
      <div style="height:640px">
        <flr-shell [sections]="sections" [currentPath]="currentPath" [hideRailOnNarrow]="true">
          <flr-app-rail shell-rail [items]="items" [actions]="actions" [current]="current" [ariaLabel]="ariaLabel">
            <flr-avatar rail-user name="Mara Lindqvist" [size]="32" />
          </flr-app-rail>
          <flr-app-switcher shell-switcher [items]="apps" current="ferrtrack" />
          <flr-app-rail-sheet
            shell-breadcrumb-lead
            title="Accounts"
            [items]="items"
            [actions]="actions"
            [current]="current"
          />
          <div style="padding:32px">Page content</div>
        </flr-shell>
      </div>
    `,
  }),
};
