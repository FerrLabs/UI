import {
  provideSiteChrome,
  SiteFooterComponent,
  SiteNavbarComponent,
  SiteShellComponent,
  type SiteChromeConfig,
} from '@ferrlabs/ui-ng';
import type { Meta, StoryObj } from '@storybook/angular';
import { applicationConfig, moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const CHROME: SiteChromeConfig = {
  origin: 'https://ferrflow.com',
  logoSvg:
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M4 6h16M4 12h10M4 18h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  wordmark: 'Ferr',
  wordmarkAccent: 'Flow',
  navLinks: [
    { label: 'Docs', href: '/docs' },
    { label: 'Playground', href: '/playground' },
    { label: 'Changelog', href: 'https://ferrlabs.com/changelog/', external: true },
    { label: 'GitHub', href: 'https://github.com/FerrLabs/FerrFlow', external: true },
  ],
  cta: { label: 'Get started', href: '/docs/getting-started' },
  footer: {
    tagline: 'Universal semantic versioning, one binary.',
    backLabel: 'a FerrLabs product',
    backHref: 'https://ferrlabs.com',
    columns: [
      {
        title: 'Product',
        links: [
          { label: 'Docs', href: '/docs' },
          { label: 'Playground', href: '/playground' },
        ],
      },
      {
        title: 'Company',
        links: [
          { label: 'FerrLabs', href: 'https://ferrlabs.com', external: true },
          { label: 'GitHub', href: 'https://github.com/FerrLabs', external: true },
        ],
      },
    ],
    bottomLeft: '© 2026 FerrLabs',
    bottomRight: 'MIT OR Apache-2.0',
  },
  labels: { menu: 'Menu', close: 'Close', openMenu: 'Open menu' },
};

const meta: Meta = {
  title: 'Site chrome/Navbar & Footer',
  decorators: [
    applicationConfig({ providers: [provideSiteChrome(CHROME)] }),
    moduleMetadata({
      imports: [SiteNavbarComponent, SiteFooterComponent, SiteShellComponent],
    }),
  ],
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj;

export const Navbar: Story = { render: () => ({ template: `<flr-site-navbar />` }) };

export const NavbarAllLocales: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideSiteChrome({
          ...CHROME,
          locales: ['en', 'fr', 'de', 'es', 'it', 'pt', 'nl', 'ja'],
        }),
      ],
    }),
  ],
  render: () => ({ template: `<flr-site-navbar />` }),
};

export const Footer: Story = {
  render: () => ({ template: `<flr-site-footer />` }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('© 2026 FerrLabs')).toBeInTheDocument();
    await expect(canvas.getByText('MIT OR Apache-2.0')).toBeInTheDocument();
  },
};

export const FooterWithoutBottomRight: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideSiteChrome({ ...CHROME, footer: { ...CHROME.footer, bottomRight: undefined } }),
      ],
    }),
  ],
  render: () => ({ template: `<flr-site-footer />` }),
  play: async ({ canvasElement }) => {
    const texts = canvasElement.querySelectorAll('.footer__bottom-text');
    await expect(texts).toHaveLength(1);
    await expect(texts[0]).toHaveTextContent('© 2026 FerrLabs');
  },
};

// A site that ships one language. The switcher is not rendered at all, because
// the locale it would offer was never built and the link goes to a 404.
export const NavbarSingleLocale: Story = {
  decorators: [
    applicationConfig({ providers: [provideSiteChrome({ ...CHROME, locales: ['en'] })] }),
  ],
  render: () => ({ template: `<flr-site-navbar />` }),
};

export const Shell: Story = {
  render: () => ({
    template: `
      <flr-site-shell title="FerrFlow" description="Universal semantic versioning CLI">
        <section style="padding:64px 24px; max-width:720px; margin:0 auto">
          <h1 style="margin:0 0 12px">One binary, every ecosystem.</h1>
          <p style="margin:0; color:var(--color-fg-2)">
            Reads your conventional commits, bumps 14+ file formats, tags, and publishes the release.
          </p>
        </section>
      </flr-site-shell>`,
  }),
};

const WIDE_LOGO =
  '<svg viewBox="0 0 48 28" width="48" height="28" fill="none"><path d="M3 4v20M3 4h4M3 24h4M45 4v20M45 4h-4M45 24h-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/><path d="M14 22V6h9M14 14h7M29 6v16h8" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const NavbarWideLogo: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideSiteChrome({
          ...CHROME,
          logoSvg: WIDE_LOGO,
          wordmark: 'ferrlabs',
          wordmarkAccent: undefined,
          navLinks: [
            { label: 'Products', href: '/#products' },
            { label: 'About', href: '/#about' },
            { label: 'GitHub', href: 'https://github.com/FerrLabs', external: true },
          ],
          cta: null,
        }),
      ],
    }),
  ],
  render: () => ({ template: `<flr-site-navbar />` }),
  play: async ({ canvasElement }) => {
    const logo = canvasElement.querySelector('.nav__logo svg');
    await expect(logo?.getBoundingClientRect().width).toBe(48);
    await expect(logo?.getBoundingClientRect().height).toBe(28);
  },
};

function menuParts(canvasElement: HTMLElement) {
  const toggle = within(canvasElement).getByRole('button', { name: 'Open menu' });
  const dialog = canvasElement.querySelector('dialog');
  if (!dialog) throw new Error('The navbar renders no menu dialog');
  return { toggle, dialog, menu: within(dialog) };
}

export const NavbarMobileMenu: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: () => ({ template: `<flr-site-navbar />` }),
  play: async ({ canvasElement }) => {
    const { toggle, dialog, menu } = menuParts(canvasElement);
    await expect(dialog.open).toBe(false);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);
    await expect(dialog.matches(':modal')).toBe(true);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAttribute('aria-controls', dialog.id);
    await expect(document.documentElement.style.overflow).toBe('hidden');
    await expect(menu.getByRole('button', { name: 'Close' })).toHaveFocus();
    await expect(menu.getByRole('link', { name: 'Get started' })).toHaveAttribute(
      'href',
      '/docs/getting-started/',
    );
    await expect(menu.getByRole('link', { name: 'Français' })).toHaveAttribute('data-lang', 'fr');
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const NavbarMobileMenuDismissed: Story = {
  ...NavbarMobileMenu,
  play: async ({ canvasElement }) => {
    const { toggle, dialog, menu } = menuParts(canvasElement);
    localStorage.removeItem('lang-pref');
    await userEvent.click(toggle);

    const french = menu.getByRole('link', { name: 'Français' });
    french.addEventListener('click', (event) => event.preventDefault(), { once: true });
    await userEvent.click(french);
    await expect(localStorage.getItem('lang-pref')).toBe('fr');
    localStorage.removeItem('lang-pref');

    await userEvent.click(menu.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(dialog.open).toBe(false));
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'));
    await expect(toggle).toHaveFocus();
    await expect(document.documentElement.style.overflow).toBe('');
  },
};

function localePanel(): HTMLElement {
  const panel = document.querySelector<HTMLElement>('.flr-locale-picker__panel');
  if (!panel) throw new Error('The language panel is not open');
  return panel;
}

const UNTRANSLATED_PAGE = `
  <flr-site-shell title="Journal" [localeAlternates]="{ fr: null }">
    <section style="padding:64px 24px; max-width:720px; margin:0 auto">
      <h1 style="margin:0 0 12px">A post written in English only</h1>
      <p style="margin:0; color:var(--color-fg-2)">Its French translation does not exist yet.</p>
    </section>
  </flr-site-shell>`;

export const ShellUntranslatedPage: Story = {
  render: () => ({ template: UNTRANSLATED_PAGE }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      expect.stringMatching(/#main$/),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Language: English' }));
    const panel = within(await waitFor(() => localePanel()));
    await expect(panel.queryByRole('link', { name: /Français/ })).toBeNull();
    await expect(panel.getByText('Not available in this language')).toBeVisible();
    await waitFor(() => expect(panel.getByRole('link', { name: /English/ })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
  },
};

export const ShellUntranslatedPageMobileMenu: Story = {
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
  render: () => ({ template: UNTRANSLATED_PAGE }),
  play: async ({ canvasElement }) => {
    const { toggle, menu } = menuParts(canvasElement);
    await userEvent.click(toggle);
    await expect(menu.queryByRole('link', { name: /Français/ })).toBeNull();
    await waitFor(() => expect(menu.getByText('Not available in this language')).toBeVisible());
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
