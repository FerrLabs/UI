import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import {
  ListDetailComponent,
  ListDetailHeaderDirective,
  ListDetailPanelDirective,
  ListDetailPlaceholderDirective,
  StatComponent,
} from '@ferrlabs/ui-ng';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

interface Secret {
  readonly name: string;
  readonly updated: string;
  readonly versions: number;
  readonly note: string;
}

const SECRETS: readonly Secret[] = [
  {
    name: 'DATABASE_URL',
    updated: '2 days ago',
    versions: 4,
    note: 'Primary Postgres connection string.',
  },
  {
    name: 'STRIPE_WEBHOOK_SECRET',
    updated: '3 weeks ago',
    versions: 2,
    note: 'Signs incoming billing webhooks.',
  },
  {
    name: 'SMTP_PASSWORD',
    updated: '4 months ago',
    versions: 1,
    note: 'Transactional mail relay.',
  },
  {
    name: 'SENTRY_DSN',
    updated: '5 hours ago',
    versions: 7,
    note: 'Error reporting endpoint.',
  },
  {
    name: 'SESSION_SIGNING_KEY',
    updated: '1 year ago',
    versions: 3,
    note: 'Signs session cookies.',
  },
  ...['REDIS_URL', 'S3_ACCESS_KEY', 'S3_SECRET_KEY', 'OAUTH_CLIENT_SECRET', 'CRON_TOKEN'].map(
    (name) => ({ name, updated: '6 months ago', versions: 1, note: 'Rotated twice a year.' }),
  ),
  ...['METRICS_TOKEN', 'SEARCH_API_KEY', 'PUSH_CERTIFICATE'].map((name) => ({
    name,
    updated: '8 months ago',
    versions: 2,
    note: 'Owned by the platform team.',
  })),
];

@Component({
  selector: 'story-list-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListDetailComponent,
    ListDetailHeaderDirective,
    ListDetailPanelDirective,
    ListDetailPlaceholderDirective,
    StatComponent,
  ],
  styles: `
    :host {
      display: block;
      height: 420px;
      border: 1px solid var(--color-rule);
      border-radius: 8px;
      overflow: auto;
      color: var(--color-ink);
    }
    .group {
      position: sticky;
      top: 0;
      z-index: 1;
      margin: 0;
      padding: 8px 16px;
      border-bottom: 1px solid var(--color-rule);
      background: var(--color-paper-2);
      font-size: 12px;
      color: var(--color-ink-2);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      min-height: 48px;
      padding: 8px 16px;
      border: none;
      border-bottom: 1px solid var(--color-rule);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 14px;
      text-align: start;
      cursor: pointer;
    }
    .row:hover {
      background: var(--color-paper-2);
    }
    .row[aria-current='true'] {
      background: var(--color-accent-soft);
    }
    .row:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: -2px;
    }
    .row__name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-family: var(--font-mono);
      font-size: 13px;
    }
    .row__meta {
      flex: none;
      font-size: 12px;
      color: var(--color-ink-2);
    }
    .detail,
    .overview {
      padding: 24px;
    }
    .detail h2 {
      margin: 0 0 8px;
      overflow-wrap: anywhere;
      font-family: var(--font-mono);
      font-size: 18px;
    }
    .detail p {
      margin: 0 0 16px;
      font-size: 14px;
      color: var(--color-ink-2);
    }
    .overview {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 16px;
    }
  `,
  template: `
    <flr-list-detail
      listLabel="Secrets"
      detailLabel="Secret"
      [open]="selected() !== null"
      (closed)="selectedName.set(null)"
    >
      <p class="group">Production</p>
      <ul aria-label="Secrets">
        @for (secret of secrets; track secret.name) {
          <li>
            <button
              type="button"
              class="row"
              [attr.aria-current]="secret.name === selectedName() ? 'true' : null"
              (click)="selectedName.set(secret.name)"
            >
              <span class="row__name">{{ secret.name }}</span>
              <span class="row__meta">{{ secret.updated }}</span>
            </button>
          </li>
        }
      </ul>
      <ng-template flrListDetailHeader>{{ selected()?.versions }} versions</ng-template>
      <ng-template flrListDetailPanel>
        @if (selected(); as secret) {
          <div class="detail">
            <h2>{{ secret.name }}</h2>
            <p>{{ secret.note }}</p>
            <p>Updated {{ secret.updated }}.</p>
          </div>
        }
      </ng-template>
      @if (overview()) {
        <ng-template flrListDetailPlaceholder>
          <div class="overview">
            <flr-stat label="Secrets" [value]="'' + secrets.length" />
            <flr-stat label="Over 90 days" value="2" />
            <flr-stat label="Past 7 days" value="2" />
          </div>
        </ng-template>
      }
    </flr-list-detail>
  `,
})
class ListDetailStory {
  readonly overview = input(false);
  readonly initial = input<string | null>(null);

  protected readonly secrets = SECRETS;
  protected readonly selectedName = signal<string | null | undefined>(undefined);
  protected readonly selected = computed(() => {
    const picked = this.selectedName();
    const name = picked === undefined ? this.initial() : picked;
    return this.secrets.find((secret) => secret.name === name) ?? null;
  });
}

const meta: Meta<ListDetailStory> = {
  title: 'Layout/List detail',
  component: ListDetailStory,
  decorators: [moduleMetadata({ imports: [ListDetailStory] })],
  parameters: { layout: 'padded' },
  args: { overview: false, initial: null },
  render: (args) => ({
    props: args,
    template: `<story-list-detail [overview]="overview" [initial]="initial" />`,
  }),
};

export default meta;
type Story = StoryObj<ListDetailStory>;

export const NothingSelected: Story = {
  tags: ['test'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('region', { name: 'Secret' })).toBeNull();
    await expect(canvas.queryByRole('slider')).toBeNull();
    const list = canvasElement.querySelector('.flr-list-detail__list')!;
    await waitFor(() =>
      expect(list.clientWidth).toBe(canvasElement.querySelector('story-list-detail')!.clientWidth),
    );
  },
};

export const NothingSelectedWithPlaceholder: Story = {
  args: { overview: true },
  tags: ['test'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Over 90 days')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /SENTRY_DSN/ }));
    await expect(canvas.queryByText('Over 90 days')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(canvas.getByText('Over 90 days')).toBeVisible());
  },
};

export const Selected: Story = {
  args: { initial: 'STRIPE_WEBHOOK_SECRET' },
};

export const SelectExpandClose: Story = {
  tags: ['test'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole('button', { name: /DATABASE_URL/ });
    await userEvent.click(row);
    const panel = await canvas.findByRole('region', { name: 'Secret' });
    await expect(canvas.getByRole('slider', { name: 'Resize Secrets' })).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: /SMTP_PASSWORD/ }));
    await expect(canvas.getByRole('region', { name: 'Secret' })).toBe(panel);
    await waitFor(() =>
      expect(within(panel).getByRole('heading', { name: 'SMTP_PASSWORD' })).toBeVisible(),
    );

    await userEvent.click(canvas.getByRole('button', { name: 'Expand' }));
    await waitFor(() => expect(row).not.toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(row).toBeVisible());
    await expect(canvas.getByRole('button', { name: 'Expand' })).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('region', { name: 'Secret' })).toBeNull());
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /SMTP_PASSWORD/ })).toHaveFocus(),
    );
  },
};

export const Phone: Story = {
  args: { initial: 'DATABASE_URL' },
  globals: { viewport: { value: 'phone', isRotated: false } },
  tags: ['test'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const back = await canvas.findByRole('button', { name: 'Back to list' });
    await expect(canvas.queryByRole('button', { name: 'Expand' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: /SENTRY_DSN/ })).toBeNull();
    await userEvent.click(back);
    await waitFor(() => expect(canvas.getByRole('button', { name: /SENTRY_DSN/ })).toBeVisible());
  },
};

export const PhonePageScroll: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  tags: ['test'],
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('story-list-detail')!;
    const group = within(canvasElement).getByText('Production');
    await waitFor(() => expect(page.scrollHeight).toBeGreaterThan(page.clientHeight + 200));
    page.scrollTop = 200;
    await waitFor(() =>
      expect(Math.round(group.getBoundingClientRect().top)).toBe(
        Math.round(page.getBoundingClientRect().top + page.clientTop),
      ),
    );
  },
};

export const ReducedMotion: Story = {
  ...SelectExpandClose,
  parameters: { emulate: { reducedMotion: true } },
};
