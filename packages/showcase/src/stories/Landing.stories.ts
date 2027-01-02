import {
  ButtonComponent,
  CardComponent,
  FieldComponent,
  InputComponent,
  LandingComponent,
  type LandingContent,
} from '@ferrlabs/ui-ng';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const CONTENT: LandingContent = {
  hero: {
    title: 'Berth planning that follows the tide table.',
    lead: 'Quaylog reads the tide table of your harbour and tells each crew when its berth is free. Plan arrivals on one board, share it with the harbour office, and stop phoning around at dawn.',
    primary: { label: 'Create a harbour', href: 'https://app.example.com/signup' },
    secondary: { label: 'See how it works', href: '#features' },
    visual: {
      kind: 'shot',
      name: 'demo-board',
      alt: 'Placeholder for a product screenshot: a sidebar next to a board of cards.',
      wide: { width: 1440, height: 800 },
      narrow: { width: 390, height: 780 },
    },
  },
  proof: {
    label: 'Quaylog in four facts',
    facts: [
      { value: '42 harbours', label: 'Tide tables imported from the public hydrographic data' },
      { value: '15 minutes', label: 'Resolution of the berth calendar' },
      { value: 'Hosted in the EU', label: 'One region, named in the contract' },
      { value: '$0', label: 'Free for one harbour and up to ten boats' },
    ],
  },
  features: {
    title: 'What Quaylog does',
    items: [
      {
        title: 'One board for every berth',
        body: 'Each berth is a row and each arrival is a block on it. Drag an arrival to another berth and the crew gets the new time.',
        link: { label: 'Read about the board', href: 'https://docs.example.com/board' },
        visual: {
          kind: 'shot',
          name: 'demo-detail',
          alt: 'Placeholder for a product screenshot: a board of cards in three columns.',
          wide: { width: 920, height: 650 },
          narrow: { width: 390, height: 280 },
        },
      },
      {
        title: 'Arrivals from the command line',
        body: 'The CLI books a berth from a script, so a fleet operator can plan a whole week in one run.',
        visual: {
          kind: 'code',
          label: 'Terminal',
          lines: [
            'quaylog berth book --boat "Mistral" --from 06:30',
            '',
            'Berth B4 is free from 06:15 to 09:45.',
            'Booked for Mistral, 06:30 to 08:00.',
          ],
        },
      },
      {
        title: 'A page the harbour office can read',
        body: 'Share a read-only link to the day plan. It needs no account and updates when the plan changes.',
        visual: {
          kind: 'shot',
          name: 'demo-detail',
          alt: 'Placeholder for a product screenshot: the shared day plan as a board of cards.',
          wide: { width: 920, height: 650 },
          narrow: { width: 390, height: 280 },
        },
      },
    ],
  },
  steps: {
    title: 'From sign-up to a planned week',
    items: [
      {
        title: 'Create your harbour',
        body: 'Pick it from the list and its tide table is imported.',
      },
      { title: 'Add your berths', body: 'Give each berth a name, a length and a draught.' },
      { title: 'Invite the crews', body: 'Each crew gets a link to book and move its arrivals.' },
      { title: 'Share the day plan', body: 'Send the read-only link to the harbour office.' },
    ],
    visual: {
      kind: 'code',
      label: 'quaylog.toml',
      lines: [
        '[harbour]',
        'name = "Port Example"',
        'tide_table = "public"',
        '',
        '[berths]',
        'count = 12',
      ],
    },
  },
  plans: {
    title: 'Plans and pricing',
    link: { label: 'Compare the plans', href: 'https://example.com/pricing' },
    items: [
      { name: 'Free', price: '$0', unit: 'forever', tagline: 'One harbour and up to ten boats.' },
      {
        name: 'Crew',
        price: '$12',
        unit: 'per boat / month',
        tagline: 'Every harbour, no limit on boats.',
      },
      {
        name: 'Port',
        price: '$240',
        unit: 'per harbour / month',
        tagline: 'For harbour offices that plan for everyone.',
      },
    ],
  },
  faq: {
    anchor: 'questions',
    title: 'Common questions',
    items: [
      {
        question: 'Where do the tide tables come from?',
        answer:
          'From the public hydrographic data of each country. Quaylog imports the table when you create the harbour and refreshes it every night.',
      },
      {
        question: 'Can a crew book without an account?',
        answer:
          'Yes. A crew books from the link you send it. An account is only needed to manage berths.',
      },
      {
        question: 'Where is my data hosted?',
        answer: 'In one region of the European Union, named in the contract.',
      },
    ],
  },
  closing: {
    title: 'Plan your first week today.',
    lead: 'Create a harbour, add your berths and send the link to your crews.',
    action: { label: 'Create a harbour', href: 'https://app.example.com/signup' },
  },
};

const BARE: LandingContent = { ...CONTENT, steps: null, plans: null, faq: null };

const SLOTTED: LandingContent = {
  ...BARE,
  hero: { ...CONTENT.hero, visual: null },
  closing: { ...CONTENT.closing, action: null },
};

const PANEL =
  'background:var(--color-paper);color:var(--color-ink);padding:24px;border-radius:var(--radius-card);corner-shape:var(--corner-shape, round)';

const MARKED_LINK =
  'color:var(--color-ink);text-decoration:underline;text-decoration-color:var(--flr-landing-mark);text-underline-offset:4px';

const LONG: LandingContent = {
  ...BARE,
  hero: {
    ...CONTENT.hero,
    primary: {
      label: 'Join the waiting list for harbour offices',
      href: 'https://app.example.com/waitlist',
    },
    secondary: { label: 'See how the berth board works', href: '#features' },
  },
  closing: {
    title: 'Plan the first week of your harbour with every crew on the same board.',
    lead: 'Create a harbour, add your berths and send the link to your crews. The harbour office reads the same plan without an account.',
    action: {
      label: 'Join the waiting list for harbour offices',
      href: 'https://app.example.com/waitlist',
    },
  },
};

const meta: Meta<LandingComponent> = {
  title: 'Site chrome/Landing',
  component: LandingComponent,
  decorators: [
    moduleMetadata({
      imports: [LandingComponent, ButtonComponent, CardComponent, FieldComponent, InputComponent],
    }),
  ],
  parameters: { layout: 'fullscreen' },
  args: { content: CONTENT },
  render: (args) => ({ props: args, template: `<flr-landing [content]="content" />` }),
};

export default meta;
type Story = StoryObj<LandingComponent>;

export const Default: Story = {};

export const OpenQuestion: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const answer = canvas.getByText('In one region of the European Union, named in the contract.');
    await expect(answer).not.toBeVisible();
    await userEvent.click(canvas.getByText('Where is my data hosted?'));
    await waitFor(() => expect(answer).toBeVisible());
  },
};

export const WithoutOptionalSections: Story = {
  args: { content: BARE },
  play: async ({ canvasElement }) => {
    const headings = [...canvasElement.querySelectorAll('h2')].map((h) => h.textContent?.trim());
    await expect(headings).toEqual(['What Quaylog does', 'Plan your first week today.']);
  },
};

export const Slots: Story = {
  args: { content: SLOTTED },
  render: (args) => ({
    props: args,
    template: `
      <flr-landing [content]="content">
        <flr-card landing-hero padding="lg">
          <form style="display:flex;flex-wrap:wrap;gap:12px;align-items:end" onsubmit="return false">
            <flr-field label="Harbour" style="flex:1 1 240px">
              <flr-input name="harbour" placeholder="Port Example" />
            </flr-field>
            <flr-button type="submit" size="lg">Show the free berths</flr-button>
          </form>
        </flr-card>
        <p landing-proof style="margin:24px 0 0;color:var(--color-ink-2)">
          Figures from the
          <a href="https://status.example.com" style="${MARKED_LINK}">public status page</a>,
          updated every night.
        </p>
        <form landing-closing style="${PANEL}" onsubmit="return false">
          <flr-field label="Work email">
            <flr-input name="email" type="email" autocomplete="email" />
          </flr-field>
          <div style="margin-top:16px">
            <flr-button type="submit" size="lg" [fullWidth]="true">Request an invite</flr-button>
          </div>
        </form>
      </flr-landing>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('.flr-landing-hero picture')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Show the free berths' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Request an invite' })).toBeVisible();
    await expect(canvas.queryByRole('link', { name: 'Create a harbour' })).not.toBeNull();
  },
};

export const WithoutProof: Story = {
  args: { content: { ...CONTENT, proof: null } },
  play: async ({ canvasElement }) => {
    const band = canvasElement.querySelector('.flr-landing-proof');
    await expect(band?.getBoundingClientRect().height).toBe(0);
  },
};

export const ProofSlotAlone: Story = {
  args: { content: { ...BARE, proof: null } },
  render: (args) => ({
    props: args,
    template: `
      <flr-landing [content]="content">
        <div landing-proof>
          <h2 style="margin:0;font-size:20px;font-weight:500;color:var(--color-ink)">
            Measured on the status page
          </h2>
          <p style="margin:8px 0 0;max-width:60ch;color:var(--color-ink-2)">
            The tide sync of the last night took 41 seconds for 42 harbours. Figures from the
            <a href="https://status.example.com" style="${MARKED_LINK}">public status page</a>,
            updated every night.
          </p>
        </div>
      </flr-landing>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('.flr-landing-proof__facts')).toBeNull();
    await expect(
      canvas.getByRole('heading', { name: 'Measured on the status page' }),
    ).toBeVisible();
  },
};

export const LongCopy: Story = {
  args: { content: LONG },
  render: (args) => ({
    props: args,
    template: `
      <flr-landing [content]="content">
        <form landing-closing style="${PANEL}" onsubmit="return false">
          <flr-field label="Work email">
            <flr-input name="email" type="email" autocomplete="email" />
          </flr-field>
          <div style="margin-top:16px">
            <flr-button type="submit" size="lg" [fullWidth]="true">Request an invite</flr-button>
          </div>
        </form>
      </flr-landing>`,
  }),
};

export const TunedAccent: Story = {
  render: (args) => ({
    props: args,
    template: `<flr-landing [content]="content" style="--flr-landing-accent: color-mix(in srgb, var(--color-accent) 72%, var(--color-ferrlabs-slate))" />`,
  }),
};

export const Phone: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  parameters: { emulate: { touch: true } },
};

export const NarrowPhone: Story = {
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
  parameters: { emulate: { touch: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const output = await waitFor(() => canvas.getByRole('region', { name: 'Terminal' }));
    await expect(output.tagName).toBe('PRE');
    await expect(output.tabIndex).toBe(0);
    await expect(output.scrollWidth).toBeGreaterThan(output.clientWidth);
  },
};
