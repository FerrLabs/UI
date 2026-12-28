import {
  AppSwitcherComponent,
  DEFAULT_APPS,
  ProjectSwitcherComponent,
  ShellComponent,
  type ProjectSwitcherItem,
} from '@ferrlabs/ui-ng';
import { icons } from '@ferrlabs/ui-foundation/icons';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const TEAMS = ['Support', 'Billing', 'Sales', 'Ops', 'Legal', 'Press', 'Hiring'];

const ACCOUNTS: readonly ProjectSwitcherItem[] = Array.from({ length: 28 }, (_, index) => {
  const team = TEAMS[index % TEAMS.length];
  const region = ['Europe', 'Americas', 'Asia', 'Africa'][Math.floor(index / TEAMS.length)];
  return {
    id: `account-${index + 1}`,
    label: `${team} ${region}`,
    meta: `${team.toLowerCase()}.${region.toLowerCase()}@example.com`,
  };
});

const SECTIONS = [
  {
    title: 'Mail',
    items: [
      { id: 'inbox', label: 'Inbox', href: '/inbox', icon: icons.inbox, badge: 4 },
      { id: 'sent', label: 'Sent', href: '/sent', icon: icons.mail },
      { id: 'archive', label: 'Archive', href: '/archive', icon: icons.bookmark },
    ],
  },
];

const meta: Meta<ShellComponent> = {
  title: 'App chrome/Shell switchers',
  component: ShellComponent,
  decorators: [
    moduleMetadata({
      imports: [ShellComponent, AppSwitcherComponent, ProjectSwitcherComponent],
    }),
  ],
  args: { sections: SECTIONS, currentPath: '/inbox', collapsed: false },
  parameters: {
    layout: 'fullscreen',
    viewport: {
      options: {
        veryShortDesktop: {
          name: 'Very short desktop (1280 x 260)',
          styles: { width: '1280px', height: '260px' },
          type: 'desktop',
        },
        shortDesktop: {
          name: 'Short desktop (1280 x 400)',
          styles: { width: '1280px', height: '400px' },
          type: 'desktop',
        },
        zoomedDesktop: {
          name: 'Desktop at 200% zoom (640 x 400)',
          styles: { width: '640px', height: '400px' },
          type: 'desktop',
        },
        shortPhone: {
          name: 'Short phone (320 x 480)',
          styles: { width: '320px', height: '480px' },
          type: 'mobile',
        },
      },
    },
  },
  render: (args) => ({
    props: {
      ...args,
      apps: DEFAULT_APPS,
      accounts: ACCOUNTS,
      currentAccount: ACCOUNTS[0],
    },
    template: `
      <flr-shell
        productName="FerrFleet" [sections]="sections" [currentPath]="currentPath"
        [(collapsed)]="collapsed"
      >
        <flr-app-switcher shell-switcher [items]="apps" current="ferrfleet">
          <a switcher-footer href="/products">Manage subscriptions</a>
        </flr-app-switcher>
        <flr-project-switcher
          shell-brand
          variant="brand"
          title="Switch account"
          searchPlaceholder="Search accounts…"
          emptyState="No accounts yet"
          noResultsState="No matching account"
          createLabel="Add account"
          [current]="currentAccount"
          [items]="accounts"
        />
        <div style="padding:24px">
          <h2 style="margin:0 0 8px">Inbox</h2>
          <p style="margin:0; color:var(--color-fg-2)">Four unread conversations.</p>
        </div>
      </flr-shell>`,
  }),
};

export default meta;
type Story = StoryObj<ShellComponent>;

function find<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`${selector} not found`);
  return element;
}

function settled(panel: HTMLElement): Promise<void> {
  return waitFor(() => expect(panel.getAnimations()).toHaveLength(0));
}

async function openAccounts(canvasElement: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(find(canvasElement, '.flr-ps__brand'));
  const panel = await waitFor(() => find<HTMLElement>(document.body, '.flr-ps__panel'));
  await settled(panel);
  return panel;
}

async function openApps(canvasElement: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(find(canvasElement, '.flr-as__trigger'));
  const panel = await waitFor(() => find<HTMLElement>(document.body, '.flr-as__panel'));
  await settled(panel);
  return panel;
}

async function openDrawer(canvasElement: HTMLElement): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Open navigation' }));
  const rail = find<HTMLElement>(canvasElement, '.flr-sb');
  await waitFor(() => expect(rail.getBoundingClientRect().left).toBe(0));
}

function expectOnTop(panel: HTMLElement): void {
  const box = panel.getBoundingClientRect();
  const points = [0.1, 0.5, 0.9].flatMap((x) =>
    [0.1, 0.5, 0.9].map((y) => [box.left + box.width * x, box.top + box.height * y]),
  );
  for (const [x, y] of points) {
    expect(panel.contains(document.elementFromPoint(x, y))).toBe(true);
  }
}

function expectInside(inner: HTMLElement, outer: DOMRect): void {
  const box = inner.getBoundingClientRect();
  expect(box.top).toBeGreaterThanOrEqual(Math.floor(outer.top));
  expect(box.bottom).toBeLessThanOrEqual(Math.ceil(outer.bottom));
}

async function expectAddAccountReachable(canvasElement: HTMLElement): Promise<void> {
  const panel = await openAccounts(canvasElement);
  const add = within(panel).getByRole('button', { name: 'Add account' });
  const list = find<HTMLElement>(panel, '.flr-ps__list');
  await waitFor(() => {
    expectInside(add, new DOMRect(0, 0, window.innerWidth, window.innerHeight));
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
  });
  const box = add.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  await expect(add.contains(hit)).toBe(true);
}

async function expectManageSubscriptionsReachable(canvasElement: HTMLElement): Promise<void> {
  const panel = await openApps(canvasElement);
  const link = within(panel).getByRole('link', { name: 'Manage subscriptions' });
  await waitFor(() => expectInside(link, new DOMRect(0, 0, window.innerWidth, window.innerHeight)));
  const box = link.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  await expect(link.contains(hit)).toBe(true);
}

export const Default: Story = {};

export const CollapsedRailPanelsOpenAboveTheContent: Story = {
  args: { collapsed: true },
  play: async ({ canvasElement }) => {
    const rail = find<HTMLElement>(canvasElement, '.flr-sb');
    const accounts = await openAccounts(canvasElement);
    await expect(accounts.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      rail.getBoundingClientRect().right,
    );
    expectOnTop(accounts);
    await userEvent.keyboard('{Escape}');
    const apps = await openApps(canvasElement);
    await expect(apps.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      rail.getBoundingClientRect().right,
    );
    expectOnTop(apps);
  },
};

export const ExpandedRailPanelsOpenAboveTheContent: Story = {
  play: async ({ canvasElement }) => {
    expectOnTop(await openAccounts(canvasElement));
    await userEvent.keyboard('{Escape}');
    expectOnTop(await openApps(canvasElement));
  },
};

export const ShortViewportKeepsAddAccountReachable: Story = {
  globals: { viewport: { value: 'shortDesktop', isRotated: false } },
  play: async ({ canvasElement }) => expectAddAccountReachable(canvasElement),
};

export const ShortViewportCollapsedKeepsAddAccountReachable: Story = {
  ...ShortViewportKeepsAddAccountReachable,
  args: { collapsed: true },
};

export const ShortViewportKeepsManageSubscriptionsReachable: Story = {
  globals: { viewport: { value: 'veryShortDesktop', isRotated: false } },
  play: async ({ canvasElement, args }) => {
    await expectManageSubscriptionsReachable(canvasElement);
    const panel = find<HTMLElement>(document.body, '.flr-as__panel');
    const list = find<HTMLElement>(panel, '.flr-as__list');
    if (!args.collapsed) await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    await expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
  },
};

export const ShortViewportCollapsedKeepsManageSubscriptionsReachable: Story = {
  ...ShortViewportKeepsManageSubscriptionsReachable,
  args: { collapsed: true },
};

export const ZoomedViewportKeepsManageSubscriptionsReachable: Story = {
  globals: { viewport: { value: 'zoomedDesktop', isRotated: false } },
  play: async ({ canvasElement }) => {
    await openDrawer(canvasElement);
    await expectManageSubscriptionsReachable(canvasElement);
  },
};

export const ShortPhoneKeepsManageSubscriptionsReachable: Story = {
  ...ZoomedViewportKeepsManageSubscriptionsReachable,
  globals: { viewport: { value: 'shortPhone', isRotated: false } },
};

export const PanelsOpenAboveContentWithItsOwnZIndex: Story = {
  render: (args) => ({
    props: { ...args, apps: DEFAULT_APPS, accounts: ACCOUNTS, currentAccount: ACCOUNTS[0] },
    template: `
      <flr-shell productName="FerrFleet" [sections]="sections" [currentPath]="currentPath">
        <flr-app-switcher shell-switcher [items]="apps" current="ferrfleet">
          <a switcher-footer href="/products">Manage subscriptions</a>
        </flr-app-switcher>
        <flr-project-switcher
          shell-brand variant="brand" title="Switch account" createLabel="Add account"
          [current]="currentAccount" [items]="accounts"
        />
        <div style="position:relative; z-index:100000; min-height:100vh; background:#fde68a">
          Content with its own stacking order
        </div>
      </flr-shell>`,
  }),
  play: async ({ canvasElement }) => {
    expectOnTop(await openAccounts(canvasElement));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('.flr-ps__panel')).toBeNull());
    expectOnTop(await openApps(canvasElement));
  },
};

export const ZoomedViewportKeepsAddAccountReachable: Story = {
  globals: { viewport: { value: 'zoomedDesktop', isRotated: false } },
  play: async ({ canvasElement }) => {
    await openDrawer(canvasElement);
    await expectAddAccountReachable(canvasElement);
  },
};

export const ShortPhoneKeepsAddAccountReachable: Story = {
  ...ZoomedViewportKeepsAddAccountReachable,
  globals: { viewport: { value: 'shortPhone', isRotated: false } },
};

export const TallViewportUsesTheRoomForTheList: Story = {
  play: async ({ canvasElement }) => {
    const panel = await openAccounts(canvasElement);
    await waitFor(() => {
      expect(find<HTMLElement>(panel, '.flr-ps__list').clientHeight).toBeGreaterThan(260);
      expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    });
  },
};

export const ArrowKeysKeepTheHighlightInView: Story = {
  play: async ({ canvasElement }) => {
    const panel = await openAccounts(canvasElement);
    const list = find<HTMLElement>(panel, '.flr-ps__list');
    const search = within(panel).getByRole('textbox', { name: 'Switch account' });
    await waitFor(() => expect(document.activeElement).toBe(search));
    const highlighted = () => find<HTMLElement>(panel, '.flr-ps__item--hl');
    await userEvent.keyboard('{ArrowDown>12/}');
    await expect(highlighted().textContent).toContain(ACCOUNTS[12].label);
    expectInside(highlighted(), list.getBoundingClientRect());
    await userEvent.keyboard('{End}');
    await expect(highlighted().textContent).toContain(ACCOUNTS[27].meta);
    expectInside(highlighted(), list.getBoundingClientRect());
    await userEvent.keyboard('{Home}');
    await expect(highlighted().textContent).toContain(ACCOUNTS[0].meta);
    expectInside(highlighted(), list.getBoundingClientRect());
    await userEvent.keyboard('{ArrowUp}');
    expectInside(highlighted(), list.getBoundingClientRect());
  },
};

export const TabPastAddAccountClosesTheAccountPanel: Story = {
  play: async ({ canvasElement }) => {
    const trigger = find<HTMLElement>(canvasElement, '.flr-ps__brand');
    const panel = await openAccounts(canvasElement);
    within(panel).getByRole('button', { name: 'Add account' }).focus();
    await userEvent.tab();
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
    await expect(document.activeElement).toBe(
      within(canvasElement).getByRole('link', { name: /Inbox/ }),
    );
  },
};

export const ShiftTabPastTheTriggerClosesTheAccountPanel: Story = {
  play: async ({ canvasElement }) => {
    const trigger = find<HTMLElement>(canvasElement, '.flr-ps__brand');
    const panel = await openAccounts(canvasElement);
    const search = within(panel).getByRole('textbox', { name: 'Switch account' });
    await waitFor(() => expect(document.activeElement).toBe(search));
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(trigger);
    await expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await userEvent.tab({ shift: true });
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
    await expect(canvasElement.querySelector('flr-project-switcher :focus')).toBeNull();
  },
};

export const TabPastTheLastAppClosesTheAppPanel: Story = {
  play: async ({ canvasElement }) => {
    const trigger = find<HTMLElement>(canvasElement, '.flr-as__trigger');
    const panel = await openApps(canvasElement);
    within(panel).getByRole('link', { name: 'Manage subscriptions' }).focus();
    await userEvent.tab();
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
    await expect(document.activeElement).toBe(find(canvasElement, '.flr-ps__brand'));
  },
};

export const ClickOnThePanelBackgroundKeepsItOpen: Story = {
  play: async ({ canvasElement }) => {
    const trigger = find<HTMLElement>(canvasElement, '.flr-ps__brand');
    const panel = await openAccounts(canvasElement);
    await userEvent.click(find(panel, '.flr-ps__sep'));
    await expect(trigger.getAttribute('aria-expanded')).toBe('true');
  },
};

export const SearchWithoutAMatchSaysSo: Story = {
  play: async ({ canvasElement }) => {
    const panel = await openAccounts(canvasElement);
    const search = within(panel).getByRole('textbox', { name: 'Switch account' });
    await userEvent.type(search, 'zzz');
    const empty = await waitFor(() => find<HTMLElement>(panel, '.flr-ps__empty'));
    await expect(empty.textContent?.trim()).toBe('No matching account');
    await userEvent.clear(search);
    await userEvent.type(search, 'press.asia@');
    await waitFor(() => {
      const rows = [...panel.querySelectorAll('.flr-ps__item-label')].map((row) =>
        row.textContent?.trim(),
      );
      expect(rows).toEqual(['Press Asia']);
    });
  },
};

export const NoAccountsHidesTheSearch: Story = {
  render: (args) => ({
    props: args,
    template: `
      <flr-shell productName="FerrFleet" [sections]="sections" [currentPath]="currentPath">
        <flr-project-switcher
          shell-brand
          variant="brand"
          title="Switch account"
          emptyState="No accounts yet"
          noResultsState="No matching account"
          createLabel="Add account"
          [placeholder]="{ label: 'No account' }"
          [items]="[]"
        />
        <div style="padding:24px">Inbox</div>
      </flr-shell>`,
  }),
  play: async ({ canvasElement }) => {
    const panel = await openAccounts(canvasElement);
    await expect(within(panel).queryByRole('textbox')).toBeNull();
    await expect(find(panel, '.flr-ps__empty').textContent?.trim()).toBe('No accounts yet');
    await expect(within(panel).getByRole('button', { name: 'Add account' })).toBeVisible();
  },
};

export const RowTooltipsShowTheAccountNotThePanelTitle: Story = {
  play: async ({ canvasElement }) => {
    await expect(find(canvasElement, 'flr-project-switcher').hasAttribute('title')).toBe(false);
    const panel = await openAccounts(canvasElement);
    const row = find<HTMLElement>(panel, '.flr-ps__item');
    await expect(row.title).toBe(ACCOUNTS[0].label);
    await expect(within(panel).queryByText('Switch account')).toBeNull();
    await expect(panel.getAttribute('aria-label')).toBe('Switch account');
  },
};

export const ReducedMotionOpensAndClosesWithoutAnimation: Story = {
  parameters: { emulate: { reducedMotion: true } },
  play: async ({ canvasElement }) => {
    await userEvent.click(find(canvasElement, '.flr-ps__brand'));
    const accounts = find<HTMLElement>(document.body, '.flr-ps__panel');
    await expect(getComputedStyle(accounts).animationName).toBe('none');
    await expect(accounts.getAnimations()).toHaveLength(0);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('.flr-ps__panel')).toBeNull());
    await userEvent.click(find(canvasElement, '.flr-as__trigger'));
    const apps = find<HTMLElement>(document.body, '.flr-as__panel');
    await expect(getComputedStyle(apps).animationName).toBe('none');
    await expect(apps.getAnimations()).toHaveLength(0);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('.flr-as__panel')).toBeNull());
  },
};

export const MotionAnimatesOnlyOpacityAndTransform: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(find(canvasElement, '.flr-ps__brand'));
    const panel = find<HTMLElement>(document.body, '.flr-ps__panel');
    const animated = (element: HTMLElement) =>
      element.getAnimations().flatMap((animation) => {
        const frames = (animation.effect as KeyframeEffect).getKeyframes();
        return frames.flatMap((frame) =>
          Object.keys(frame).filter(
            (key) => !['offset', 'computedOffset', 'easing', 'composite'].includes(key),
          ),
        );
      });
    await expect(new Set(animated(panel))).toEqual(new Set(['opacity', 'transform']));
    await settled(panel);
    await userEvent.keyboard('{Escape}');
    await expect(new Set(animated(panel))).toEqual(new Set(['opacity', 'transform']));
    await waitFor(() => expect(document.querySelector('.flr-ps__panel')).toBeNull());
  },
};

export const TouchOpensWithoutFocusingTheSearch: Story = {
  parameters: { emulate: { touch: true } },
  play: async ({ canvasElement }) => {
    const panel = await openAccounts(canvasElement);
    const search = within(panel).getByRole('textbox', { name: 'Switch account' });
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect(document.activeElement).not.toBe(search);
    await expect(Number.parseFloat(getComputedStyle(search).fontSize)).toBeGreaterThanOrEqual(16);
  },
};

const KEY_CODES = { ArrowDown: 40, ArrowUp: 38, End: 35, Home: 36 } as const;

function press(key: string): void {
  const keyCode = KEY_CODES[key as keyof typeof KEY_CODES] ?? key.toUpperCase().codePointAt(0);
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }),
  );
}

export const ArrowKeysMoveThroughTheApps: Story = {
  play: async ({ canvasElement }) => {
    const panel = await openApps(canvasElement);
    const rows = [...panel.querySelectorAll<HTMLElement>('.flr-as__item')];
    const names = rows.map((row) => find(row, '.flr-as__name').textContent?.trim());
    await expect(names).toEqual(['FerrLabs', 'FerrGrowth', 'FerrFleet', 'FerrTrack', 'FerrVault']);
    press('ArrowDown');
    await expect(document.activeElement).toBe(rows[0]);
    press('ArrowDown');
    await expect(document.activeElement).toBe(rows[1]);
    press('End');
    await expect(document.activeElement).toBe(rows[4]);
    press('ArrowDown');
    await expect(document.activeElement).toBe(rows[0]);
    press('ArrowUp');
    await expect(document.activeElement).toBe(rows[4]);
    press('Home');
    await expect(document.activeElement).toBe(rows[0]);
    rows[1].focus();
    press('ArrowDown');
    await expect(document.activeElement).toBe(rows[2]);
    for (const letter of 'ferrl') press(letter);
    await waitFor(() => expect(document.activeElement).toBe(rows[0]));
  },
};
