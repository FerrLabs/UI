import { UserMenuComponent } from '@ferrlabs/ui-ng';
import { icons } from '@ferrlabs/ui-foundation/icons';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const ITEMS = [
  { id: 'profile', label: 'Profile', href: '/profile', icon: icons.profile },
  { id: 'preferences', label: 'Preferences', href: '/preferences', icon: icons.prefs },
  { id: 'shortcuts', label: 'Keyboard shortcuts', icon: icons.keyboard, shortcut: '?' },
  { id: 'signout', label: 'Sign out', icon: icons.signOut, danger: true },
];

const LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
];

const meta: Meta<UserMenuComponent> = {
  title: 'App chrome/UserMenu',
  component: UserMenuComponent,
  decorators: [moduleMetadata({ imports: [UserMenuComponent] })],
  args: {
    name: 'Bryan Ferrando',
    email: 'bryan@ferrlabs.com',
    items: ITEMS,
    showName: true,
    locales: LOCALES,
    locale: 'en',
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex; justify-content:flex-end; padding:16px">
        <flr-user-menu
          [name]="name"
          [email]="email"
          [items]="items"
          [showName]="showName"
          [locales]="locales"
          [locale]="locale"
          (localeChange)="locale = $event"
        />
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<UserMenuComponent>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const root = canvasElement.ownerDocument.documentElement;
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Bryan Ferrando/ }));
    const menu = await page.findByRole('menu');

    expect(within(menu).getByRole('menuitem', { name: /Keyboard shortcuts/ })).toContainHTML(
      '?</kbd>',
    );
    expect(within(menu).getByRole('menuitemradio', { name: 'System' })).toBeChecked();

    await userEvent.click(within(menu).getByRole('menuitemradio', { name: 'Dark' }));
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(page.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(within(menu).getByRole('menuitemradio', { name: 'System' }));

    const languageRow = within(menu).getByRole('menuitem', { name: /Language/ });
    expect(languageRow.querySelector('path[d="m22 22-5-10-5 10"]')).not.toBeNull();
    await userEvent.click(languageRow);
    const english = await within(menu).findByRole('menuitemradio', { name: 'English' });
    expect(english).toBeChecked();
    await waitFor(() => expect(english).toHaveFocus());

    await userEvent.keyboard('{Escape}');
    const language = await within(menu).findByRole('menuitem', { name: /Language/ });
    await waitFor(() => expect(language).toHaveFocus());

    await userEvent.click(language);
    await userEvent.click(await within(menu).findByRole('menuitemradio', { name: 'Français' }));
    expect(await within(menu).findByRole('menuitem', { name: /Language/ })).toHaveTextContent(
      'Français',
    );
  },
};

export const WithoutLanguages: Story = { args: { locales: [] } };

export const GlyphIcons: Story = {
  args: {
    locales: [],
    items: [
      { id: 'shortcuts', label: 'Keyboard shortcuts', icon: icons.keyboard, shortcut: '?' },
      { id: 'settings', label: 'Settings', href: '/settings', icon: icons.settings },
      { id: 'signout', label: 'Sign out', danger: true },
    ],
  },
};

export const AvatarOnly: Story = { args: { showName: false } };
