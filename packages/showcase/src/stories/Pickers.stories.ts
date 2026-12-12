import { signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  CardComponent,
  ComboboxComponent,
  FieldComponent,
  MultiSelectComponent,
  TreeSelectComponent,
} from '@ferrlabs/ui-ng';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const REGIONS = [
  { id: 'eu-west-1', label: 'eu-west-1', hint: 'Ireland' },
  { id: 'eu-central-1', label: 'eu-central-1', hint: 'Frankfurt' },
  { id: 'us-east-1', label: 'us-east-1', hint: 'N. Virginia' },
  { id: 'ap-south-1', label: 'ap-south-1', hint: 'Mumbai' },
];

const WORKFLOWS = [
  { value: 'wf-nightly', label: 'Nightly build', hint: 'Workflow' },
  { value: 'wf-release', label: 'Release train', hint: 'Workflow' },
  { value: 'ag-triage', label: 'Triage agent', hint: 'Agent' },
  { value: 'ag-review', label: 'Review agent', hint: 'Agent' },
];

const SONAR_PROJECTS = Array.from({ length: 23 }, (_, i) => ({
  value: `ferr_${i + 1}`,
  label: `Service ${i + 1}`,
  hint: `ferr_service_${i + 1}`,
}));

const LINKABLE = [
  {
    value: 'ferr_api',
    label: 'Backend API',
    hint: 'ferr_api',
    disabled: true,
    disabledReason: 'Linked to Mobile',
  },
  { value: 'ferr_web', label: 'Web app', hint: 'ferr_web' },
  { value: 'ferr_docs', label: 'Docs', hint: 'ferr_docs' },
];

const PAGE_SIZE = 10;

const GROUPS = [
  { id: 'eu', label: 'Europe', options: REGIONS.slice(0, 2) },
  { id: 'us', label: 'Americas', options: REGIONS.slice(2, 3) },
  { id: 'apac', label: 'Asia Pacific', hint: 'Higher latency', options: REGIONS.slice(3) },
];

const meta: Meta = {
  title: 'Forms/Pickers',
  decorators: [
    moduleMetadata({
      imports: [
        ReactiveFormsModule,
        CardComponent,
        ComboboxComponent,
        FieldComponent,
        MultiSelectComponent,
        TreeSelectComponent,
      ],
    }),
  ],
};

export default meta;
type Story = StoryObj;

export const MultiSelect: Story = {
  render: () => ({
    props: { options: REGIONS, picked: new FormControl(['eu-west-1']) },
    template: `
      <div style="max-width:320px">
        <flr-multi-select [options]="options" label="Regions" [formControl]="picked" />
      </div>`,
  }),
};

export const MultiSelectLoading: Story = {
  render: () => ({
    props: { options: [], picked: new FormControl([]) },
    template: `
      <div style="max-width:320px">
        <flr-multi-select [options]="options" label="Regions" [loading]="true" [formControl]="picked" />
      </div>`,
  }),
};

export const MultiSelectDropdown: Story = {
  render: () => ({
    props: { options: REGIONS, picked: new FormControl(['eu-west-1']) },
    template: `
      <div style="max-width:280px; min-height:420px">
        <flr-multi-select
          mode="dropdown"
          [options]="options"
          label="Regions"
          placeholder="Any region"
          [formControl]="picked"
        />
        <p data-testid="value" style="margin-top:12px">{{ picked.value.join(',') }}</p>
      </div>
      <p data-testid="outside">Outside</p>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: /^Regions:/ });
    const value = canvas.getByTestId('value');
    await expect(trigger).toHaveTextContent('eu-west-1');
    await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');

    await userEvent.click(trigger);
    const listbox = await overlay.findByRole('listbox');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    await userEvent.click(within(listbox).getByRole('option', { name: /us-east-1/ }));
    await waitFor(() => expect(value).toHaveTextContent('eu-west-1,us-east-1'));
    await expect(trigger).toHaveTextContent('2 selected');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveFocus();

    await userEvent.click(trigger);
    await overlay.findByRole('listbox');
    await userEvent.click(canvas.getByTestId('outside'));
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());

    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await overlay.findByRole('listbox');
    await waitFor(() => expect(overlay.getByRole('searchbox')).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}{ArrowDown} ');
    await waitFor(() => expect(value).toHaveTextContent('eu-west-1,us-east-1,eu-central-1'));
    await expect(
      within(overlay.getByRole('listbox')).getByRole('option', { name: /eu-central-1/ }),
    ).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(overlay.getByRole('button', { name: 'Clear' }));
    await waitFor(() => expect(trigger).toHaveTextContent('Any region'));
    await expect(value.textContent?.trim()).toBe('');
  },
};

function pagedMultiSearch(failFirstPageTwo: boolean, mode: 'list' | 'dropdown') {
  const all = SONAR_PROJECTS.map((o, i) => ({
    id: o.value,
    label: o.label,
    hint: o.hint,
    ...(i === 1 ? { disabled: true, disabledReason: 'Linked to Mobile' } : {}),
  }));
  const options = signal<typeof all>([]);
  const loading = signal(true);
  const loadingMore = signal(false);
  const hasMore = signal(false);
  const error = signal<string | null>(null);
  let query = '';
  let shouldFail = failFirstPageTwo;
  const matches = () => all.filter((o) => o.label.toLowerCase().includes(query));
  const search = (next: string) => {
    query = next.toLowerCase();
    loading.set(true);
    error.set(null);
    setTimeout(() => {
      const found = matches();
      options.set(found.slice(0, PAGE_SIZE));
      hasMore.set(found.length > PAGE_SIZE);
      loading.set(false);
    }, 150);
  };
  const more = () => {
    loadingMore.set(true);
    error.set(null);
    setTimeout(() => {
      loadingMore.set(false);
      if (shouldFail) {
        shouldFail = false;
        error.set('Could not load projects from SonarQube.');
        return;
      }
      const found = matches();
      const next = found.slice(0, options().length + PAGE_SIZE);
      options.set(next);
      hasMore.set(next.length < found.length);
    }, 300);
  };
  search('');
  return {
    props: {
      options,
      loading,
      loadingMore,
      hasMore,
      error,
      search,
      more,
      mode,
      picked: new FormControl<string[]>([]),
    },
    template: `
      <div style="max-width:320px; min-height:520px">
        <flr-multi-select
          [mode]="mode"
          [options]="options()"
          [loading]="loading()"
          [loadingMore]="loadingMore()"
          [hasMore]="hasMore()"
          [error]="error()"
          [localFilter]="false"
          label="SonarQube projects"
          placeholder="Choose SonarQube projects"
          searchPlaceholder="Search projects"
          searchLabel="Search projects"
          loadingText="Loading SonarQube projects…"
          noMatchText="No project matches."
          [formControl]="picked"
          (searchChange)="search($event)"
          (loadMore)="more()"
          (retry)="more()"
        />
        <p data-testid="value" style="margin-top:12px">{{ picked.value.join(',') }}</p>
      </div>`,
  };
}

export const MultiSelectAsync: Story = {
  render: () => pagedMultiSearch(false, 'dropdown'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: /^SonarQube projects:/ });
    const value = canvas.getByTestId('value');

    await userEvent.click(trigger);
    const listbox = await overlay.findByRole('listbox');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(10));
    const linked = within(listbox).getByRole('option', { name: /Service 2.*Linked to Mobile/ });
    await expect(linked).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(linked);
    await expect(value.textContent?.trim()).toBe('');
    await userEvent.click(within(listbox).getByRole('option', { name: /Service 1 / }));
    await waitFor(() => expect(value).toHaveTextContent('ferr_1'));

    await userEvent.click(overlay.getByRole('button', { name: 'Load more' }));
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(20));
    await waitFor(() =>
      expect(overlay.getByRole('status')).toHaveTextContent('20 results loaded.'),
    );
    await expect(listbox).toHaveFocus();

    await userEvent.type(overlay.getByRole('searchbox'), 'service 23');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(1));
    await userEvent.click(within(listbox).getByRole('option', { name: /Service 23/ }));
    await waitFor(() => expect(value).toHaveTextContent('ferr_1,ferr_23'));

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveTextContent('2 selected');
    await expect(value).toHaveTextContent('ferr_1,ferr_23');
  },
};

export const MultiSelectAsyncError: Story = {
  render: () => pagedMultiSearch(true, 'list'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = await canvas.findByRole('group', { name: 'SonarQube projects' });
    await waitFor(() => expect(within(group).getAllByRole('checkbox')).toHaveLength(10));
    await expect(
      within(group).getByRole('checkbox', { name: /Service 2.*Linked to Mobile/ }),
    ).toBeDisabled();

    await userEvent.click(canvas.getByRole('button', { name: 'Load more' }));
    const alert = await canvas.findByRole('alert');
    await expect(alert).toHaveTextContent('Could not load projects from SonarQube.');
    await expect(canvas.queryByRole('button', { name: 'Load more' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(within(group).getAllByRole('checkbox')).toHaveLength(20));
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

export const TreeSelect: Story = {
  render: () => ({
    props: { groups: GROUPS, picked: new FormControl(['eu-west-1', 'us-east-1']) },
    template: `
      <div style="max-width:320px">
        <flr-tree-select [groups]="groups" label="Regions" [startExpanded]="true" [formControl]="picked" />
      </div>`,
  }),
};

export const Combobox: Story = {
  render: () => ({
    props: { options: WORKFLOWS, picked: new FormControl<string | null>('wf-release') },
    template: `
      <div style="max-width:320px; min-height:360px">
        <flr-combobox
          [options]="options"
          ariaLabel="Target"
          placeholder="Pick a target"
          searchPlaceholder="Search targets"
          [formControl]="picked"
        />
        <p data-testid="value" style="margin-top:12px">{{ picked.value }}</p>
        <button type="button" data-testid="write" (click)="picked.setValue('ag-triage')">Write</button>
        <button type="button" data-testid="reset" (click)="picked.setValue(null)">Reset</button>
      </div>
      <p data-testid="outside">Outside</p>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: /^Target:/ });
    const value = canvas.getByTestId('value');
    await expect(trigger).toHaveTextContent('Release train');
    await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(canvas.getByTestId('write'));
    await expect(trigger).toHaveTextContent('Triage agent');
    await userEvent.click(canvas.getByTestId('reset'));
    await expect(trigger).toHaveTextContent('Pick a target');

    await userEvent.click(trigger);
    const listbox = await overlay.findByRole('listbox');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(listbox).not.toHaveAttribute('aria-multiselectable');
    await expect(within(listbox).getAllByRole('option')).toHaveLength(4);
    await waitFor(() =>
      expect(overlay.getByRole('combobox', { name: 'Search targets' })).toHaveFocus(),
    );

    await userEvent.keyboard('agent');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(2));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(value).toHaveTextContent('ag-review'));
    await expect(trigger).toHaveTextContent('Review agent');
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveFocus();

    await userEvent.click(trigger);
    const reopened = await overlay.findByRole('listbox');
    await expect(within(reopened).getAllByRole('option')).toHaveLength(4);
    await expect(within(reopened).getByRole('option', { name: /Review agent/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(value).toHaveTextContent('ag-review');

    await userEvent.click(trigger);
    await overlay.findByRole('listbox');
    await userEvent.keyboard('zzz');
    await waitFor(() => expect(overlay.getByRole('status')).toHaveTextContent('No match.'));
    await expect(canvasElement.ownerDocument.querySelector('.flr-ms__empty')).toBeVisible();
    await userEvent.click(canvas.getByTestId('outside'));
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());

    await userEvent.click(trigger);
    const last = await overlay.findByRole('listbox');
    await expect(last).toHaveAttribute('tabindex', '-1');
    await waitFor(() =>
      expect(overlay.getByRole('combobox', { name: 'Search targets' })).toHaveFocus(),
    );
    await userEvent.tab();
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    await overlay.findByRole('listbox');
    await waitFor(() =>
      expect(overlay.getByRole('combobox', { name: 'Search targets' })).toHaveFocus(),
    );
    await userEvent.tab({ shift: true });
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

function resolved(canvasElement: HTMLElement, token: string): string {
  const probe = canvasElement.ownerDocument.createElement('span');
  probe.style.color = `var(${token})`;
  canvasElement.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

export const ComboboxQuiet: Story = {
  render: () => ({
    props: {
      options: WORKFLOWS,
      empty: new FormControl<string | null>(null),
      picked: new FormControl<string | null>('wf-release'),
      rejected: new FormControl<string | null>('ag-triage'),
      locked: new FormControl<string | null>({ value: 'wf-nightly', disabled: true }),
    },
    template: `
      <div style="max-width:320px; min-height:520px">
        <flr-card>
          <div style="display:grid; gap:12px">
            <flr-field label="Fallback" [group]="true">
              <flr-combobox
                variant="quiet"
                [options]="options"
                ariaLabel="Fallback"
                placeholder="No fallback"
                [formControl]="empty"
              />
            </flr-field>
            <flr-field label="Target" [group]="true">
              <flr-combobox
                variant="quiet"
                [options]="options"
                ariaLabel="Target"
                searchPlaceholder="Search targets"
                [formControl]="picked"
              />
            </flr-field>
            <flr-field label="Reviewer" error="This agent is paused." [group]="true">
              <flr-combobox
                variant="quiet"
                [options]="options"
                ariaLabel="Reviewer"
                [invalid]="true"
                [formControl]="rejected"
              />
            </flr-field>
            <flr-field label="Schedule" [group]="true">
              <flr-combobox
                variant="quiet"
                [options]="options"
                ariaLabel="Schedule"
                [formControl]="locked"
              />
            </flr-field>
          </div>
        </flr-card>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    const danger = resolved(canvasElement, '--color-danger');
    const tint = resolved(canvasElement, '--color-control-tint');
    const card = resolved(canvasElement, '--color-card');
    await expect(tint).not.toBe(TRANSPARENT);

    const target = canvas.getByRole('combobox', { name: /^Target:/ });
    await expect(target).toHaveClass('flr-ms__trigger--quiet');
    await expect(getComputedStyle(target).backgroundColor).toBe(TRANSPARENT);
    await expect(getComputedStyle(target).borderTopColor).toBe(TRANSPARENT);

    const reviewer = canvas.getByRole('combobox', { name: /^Reviewer:/ });
    await expect(getComputedStyle(reviewer).borderTopColor).toBe(danger);
    await expect(getComputedStyle(reviewer).backgroundColor).toBe(TRANSPARENT);

    const schedule = canvas.getByRole('combobox', { name: /^Schedule:/ });
    await expect(schedule).toBeDisabled();
    await expect(getComputedStyle(schedule).backgroundColor).toBe(TRANSPARENT);

    await userEvent.click(target);
    const listbox = await overlay.findByRole('listbox');
    await expect(target).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() =>
      expect(overlay.getByRole('combobox', { name: 'Search targets' })).toHaveFocus(),
    );
    await waitFor(() => expect(getComputedStyle(target).backgroundColor).toBe(tint));
    await expect(getComputedStyle(target).borderTopColor).toBe(TRANSPARENT);
    await expect(getComputedStyle(target).boxShadow).toBe('none');
    const panel = listbox.closest<HTMLElement>('.flr-cb__panel') as HTMLElement;
    await expect(getComputedStyle(panel).backgroundColor).toBe(card);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());

    await userEvent.click(reviewer);
    await overlay.findByRole('listbox');
    await expect(getComputedStyle(reviewer).borderTopColor).toBe(danger);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
  },
};

export const ComboboxQuietDark: Story = { ...ComboboxQuiet, globals: { theme: 'dark' } };

export const ComboboxAsync: Story = {
  render: () => {
    const options = signal<typeof WORKFLOWS>([]);
    const loading = signal(false);
    const queries = signal<string[]>([]);
    const search = (query: string) => {
      queries.update((all) => [...all, query]);
      loading.set(true);
      setTimeout(() => {
        const q = query.toLowerCase();
        options.set(
          WORKFLOWS.filter((o) => o.value.includes(q) || o.label.toLowerCase().includes(q)),
        );
        loading.set(false);
      }, 150);
    };
    return {
      props: { options, loading, queries, search, picked: new FormControl<string | null>(null) },
      template: `
        <div style="max-width:320px; min-height:360px">
          <flr-combobox
            [options]="options()"
            [loading]="loading()"
            [localFilter]="false"
            ariaLabel="Target"
            [formControl]="picked"
            (searchChange)="search($event)"
          />
          <p data-testid="queries">{{ queries().join('|') }}</p>
          <p data-testid="value">{{ picked.value }}</p>
        </div>`,
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: /^Target:/ });
    const queries = canvas.getByTestId('queries');

    await userEvent.click(trigger);
    const listbox = await overlay.findByRole('listbox');
    const status = overlay.getByRole('status');
    await expect(status).toHaveTextContent('Nothing to choose from.');

    await userEvent.keyboard('wf-r');
    await expect(listbox).toHaveAttribute('aria-busy', 'false');
    await waitFor(() => expect(queries).toHaveTextContent('wf-r'));
    await waitFor(() => expect(status).toHaveTextContent('Loading…'));
    await expect(listbox).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(1));
    await expect(queries).not.toHaveTextContent('w|');

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('wf-release'));
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveTextContent('Release train');
    await waitFor(() => expect(queries).toHaveTextContent('wf-r|'));
  },
};

export const ComboboxLoading: Story = {
  render: () => ({
    props: { options: [], picked: new FormControl<string | null>(null) },
    template: `
      <div style="max-width:320px; min-height:200px">
        <flr-combobox [options]="options" [loading]="true" ariaLabel="Target" [formControl]="picked" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('combobox'));
    await expect(await overlay.findByRole('status')).toHaveTextContent('Loading…');
  },
};

export const ComboboxDisabledOption: Story = {
  render: () => ({
    props: { options: LINKABLE, picked: new FormControl<string | null>(null) },
    template: `
      <div style="max-width:320px; min-height:320px">
        <flr-combobox
          [options]="options"
          ariaLabel="SonarQube project"
          placeholder="Choose a SonarQube project"
          searchPlaceholder="Search projects"
          [formControl]="picked"
        />
        <p data-testid="value" style="margin-top:12px">{{ picked.value }}</p>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: /^SonarQube project:/ });
    const value = canvas.getByTestId('value');

    await userEvent.click(trigger);
    const listbox = await overlay.findByRole('listbox');
    const search = overlay.getByRole('combobox', { name: 'Search projects' });
    const linked = within(listbox).getByRole('option', { name: /Backend API.*Linked to Mobile/ });
    await expect(linked).toHaveAttribute('aria-disabled', 'true');
    await expect(within(listbox).getByRole('option', { name: /Web app/ })).not.toHaveAttribute(
      'aria-disabled',
    );
    await waitFor(() => expect(search).toHaveFocus());
    await expect(search).toHaveAttribute(
      'aria-activedescendant',
      within(listbox).getByRole('option', { name: /Web app/ }).id,
    );

    await userEvent.click(linked);
    await expect(value.textContent?.trim()).toBe('');
    await expect(overlay.getByRole('listbox')).toBeVisible();

    await userEvent.keyboard('{ArrowUp}');
    await expect(search).toHaveAttribute('aria-activedescendant', linked.id);
    await userEvent.keyboard('{Enter}');
    await expect(value.textContent?.trim()).toBe('');
    await expect(overlay.getByRole('listbox')).toBeVisible();

    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(value).toHaveTextContent('ferr_web'));
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

function pagedSearch(failFirstPageTwo: boolean) {
  const options = signal<typeof SONAR_PROJECTS>([]);
  const loading = signal(true);
  const loadingMore = signal(false);
  const hasMore = signal(false);
  const error = signal<string | null>(null);
  const requests = signal(0);
  let query = '';
  let shouldFail = failFirstPageTwo;
  const matches = () => SONAR_PROJECTS.filter((o) => o.label.toLowerCase().includes(query));
  const search = (next: string) => {
    query = next.toLowerCase();
    loading.set(true);
    error.set(null);
    options.set([]);
    setTimeout(() => {
      const all = matches();
      options.set(all.slice(0, PAGE_SIZE));
      hasMore.set(all.length > PAGE_SIZE);
      loading.set(false);
    }, 150);
  };
  const more = () => {
    requests.update((n) => n + 1);
    loadingMore.set(true);
    error.set(null);
    setTimeout(() => {
      loadingMore.set(false);
      if (shouldFail) {
        shouldFail = false;
        error.set('Could not load projects from SonarQube.');
        return;
      }
      const all = matches();
      const next = all.slice(0, options().length + PAGE_SIZE);
      options.set(next);
      hasMore.set(next.length < all.length);
    }, 400);
  };
  search('');
  return {
    props: {
      options,
      loading,
      loadingMore,
      hasMore,
      error,
      requests,
      search,
      more,
      picked: new FormControl<string | null>(null),
    },
    template: `
      <div style="max-width:320px; min-height:460px">
        <flr-combobox
          [options]="options()"
          [loading]="loading()"
          [loadingMore]="loadingMore()"
          [hasMore]="hasMore()"
          [error]="error()"
          [localFilter]="false"
          ariaLabel="SonarQube project"
          placeholder="Choose a SonarQube project"
          searchPlaceholder="Search projects"
          loadingText="Loading SonarQube projects…"
          noMatchText="No project matches."
          emptyText="The service token cannot see any project. Ask an admin to give it Browse permission."
          [formControl]="picked"
          (searchChange)="search($event)"
          (loadMore)="more()"
          (retry)="more()"
        />
        <p data-testid="requests">{{ requests() }}</p>
        <p data-testid="value">{{ picked.value }}</p>
      </div>`,
  };
}

export const ComboboxLoadMore: Story = {
  render: () => pagedSearch(false),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    const requests = canvas.getByTestId('requests');
    await userEvent.click(canvas.getByRole('combobox', { name: /^SonarQube project:/ }));
    const listbox = await overlay.findByRole('listbox');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(10));

    const status = overlay.getByRole('status');
    await expect(status.textContent).toBe('');
    await expect(listbox).toHaveAttribute('tabindex', '-1');
    await userEvent.tab();
    await expect(overlay.getByRole('button', { name: 'Load more' })).toHaveFocus();

    await userEvent.click(overlay.getByRole('button', { name: 'Load more' }));
    await waitFor(() => expect(status).toHaveTextContent('Loading more…'));
    await expect(listbox).toHaveAttribute('aria-busy', 'false');
    await expect(overlay.queryByRole('button', { name: 'Load more' })).toBeNull();
    await expect(overlay.getByRole('combobox', { name: 'Search projects' })).toHaveFocus();
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(20));
    await expect(within(listbox).getAllByRole('option')[0]).toHaveTextContent('Service 1');
    await waitFor(() => expect(status).toHaveTextContent('20 results loaded.'));
    await expect(overlay.getByRole('status')).toBe(status);

    await userEvent.keyboard('{ArrowDown}'.repeat(20));
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(23));
    await expect(requests).toHaveTextContent('2');
    await expect(overlay.queryByRole('button', { name: 'Load more' })).toBeNull();
    await waitFor(() => expect(status).toHaveTextContent('23 results loaded. No more results.'));

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('ferr_23'));
    await expect(requests).toHaveTextContent('2');
  },
};

export const ComboboxLoadingMore: Story = {
  render: () => ({
    props: { options: SONAR_PROJECTS.slice(0, 3), picked: new FormControl<string | null>(null) },
    template: `
      <div style="max-width:320px; min-height:320px">
        <flr-combobox
          [options]="options"
          [hasMore]="true"
          [loadingMore]="true"
          [localFilter]="false"
          ariaLabel="SonarQube project"
          [formControl]="picked"
        />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const overlay = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole('combobox'));
    await expect(await overlay.findByRole('status')).toHaveTextContent('Loading more…');
    await expect(overlay.getByRole('listbox')).toHaveAttribute('aria-busy', 'false');
  },
};

export const ComboboxSearchKeepsRows: Story = {
  render: () => pagedSearch(false),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('combobox', { name: /^SonarQube project:/ }));
    const listbox = await overlay.findByRole('listbox');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(10));
    const panel = listbox.closest<HTMLElement>('.flr-cb__panel') as HTMLElement;
    const settled = panel.getBoundingClientRect().height;

    await userEvent.keyboard('service 2');
    await waitFor(() => expect(listbox).toHaveAttribute('aria-busy', 'true'));
    await expect(within(listbox).getAllByRole('option')).toHaveLength(10);
    await expect(listbox).toHaveClass('flr-cb__list--dimmed');
    await expect(panel.getBoundingClientRect().height).toBe(settled);
    await expect(overlay.getByRole('status')).toHaveTextContent('Loading SonarQube projects…');
    await expect(panel.querySelector('.flr-ms__empty')).toBeNull();
    await expect(overlay.getByRole('combobox', { name: 'Search projects' })).not.toHaveAttribute(
      'aria-activedescendant',
    );

    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(5));
    await expect(listbox).toHaveAttribute('aria-busy', 'false');
    await expect(listbox).not.toHaveClass('flr-cb__list--dimmed');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('ferr_2'));
  },
};

export const ComboboxThemeChange: Story = {
  render: () => ({
    props: { options: WORKFLOWS, picked: new FormControl<string | null>(null) },
    template: `
      <div style="max-width:320px; min-height:320px">
        <flr-combobox [options]="options" ariaLabel="Target" [formControl]="picked" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const root = canvasElement.ownerDocument.documentElement;
    const overlay = within(canvasElement.ownerDocument.body);
    const host = canvasElement.querySelector('flr-combobox') as HTMLElement;
    const initial = root.dataset['theme'];
    await userEvent.click(within(canvasElement).getByRole('combobox'));
    const listbox = await overlay.findByRole('listbox');
    const panel = listbox.closest<HTMLElement>('.flr-cb__panel') as HTMLElement;
    const token = (element: HTMLElement, name: string) =>
      getComputedStyle(element).getPropertyValue(name).trim();
    const before = token(panel, '--color-card');
    await expect(before).toBe(token(host, '--color-card'));
    try {
      root.dataset['theme'] = initial === 'dark' ? 'light' : 'dark';
      await expect(token(host, '--color-card')).not.toBe(before);
      await waitFor(() => expect(token(panel, '--color-card')).toBe(token(host, '--color-card')));
      await expect(token(panel, '--color-ink')).toBe(token(host, '--color-ink'));
      await expect(getComputedStyle(panel).color).toBe(getComputedStyle(host).color);
    } finally {
      root.dataset['theme'] = initial;
    }
    await waitFor(() => expect(token(panel, '--color-card')).toBe(before));
  },
};

export const ComboboxEmpty: Story = {
  render: () => ({
    props: { options: [], picked: new FormControl<string | null>(null) },
    template: `
      <div style="max-width:320px; min-height:240px">
        <flr-combobox
          [options]="options"
          [localFilter]="false"
          ariaLabel="SonarQube project"
          emptyText="The service token cannot see any project. Ask an admin to give it Browse permission."
          [formControl]="picked"
        />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const overlay = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole('combobox'));
    await expect(await overlay.findByRole('status')).toHaveTextContent(
      'The service token cannot see any project.',
    );
    await expect(overlay.queryByRole('option')).toBeNull();
  },
};

export const ComboboxError: Story = {
  render: () => pagedSearch(true),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('combobox', { name: /^SonarQube project:/ }));
    const listbox = await overlay.findByRole('listbox');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(10));
    await userEvent.click(overlay.getByRole('button', { name: 'Load more' }));

    const alert = await overlay.findByRole('alert');
    await expect(alert).toHaveTextContent('Could not load projects from SonarQube.');
    await expect(within(listbox).getAllByRole('option')).toHaveLength(10);
    await expect(overlay.queryByRole('button', { name: 'Load more' })).toBeNull();

    const search = overlay.getByRole('combobox', { name: 'Search projects' });
    const retry = overlay.getByRole('button', { name: 'Try again' });
    await expect(listbox).toHaveAttribute('tabindex', '-1');
    await userEvent.keyboard('{ArrowDown}'.repeat(10));
    await expect(retry).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(search).toHaveFocus();
    await userEvent.tab();
    await expect(retry).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(20));
    await expect(overlay.queryByRole('alert')).toBeNull();
    await expect(overlay.getByRole('combobox', { name: 'Search projects' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(overlay.queryByRole('listbox')).toBeNull());
  },
};

export const ComboboxLoadFailed: Story = {
  render: () => {
    const retries = signal(0);
    return {
      props: { options: [], retries, picked: new FormControl<string | null>(null) },
      template: `
        <div style="max-width:320px; min-height:240px">
          <flr-combobox
            [options]="options"
            [localFilter]="false"
            error="Could not load projects from SonarQube."
            ariaLabel="SonarQube project"
            [formControl]="picked"
            (retry)="retries.set(retries() + 1)"
          />
          <p data-testid="retries">{{ retries() }}</p>
        </div>`,
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overlay = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('combobox'));
    await expect(await overlay.findByRole('alert')).toHaveTextContent(
      'Could not load projects from SonarQube.',
    );
    await expect(overlay.queryByText('Nothing to choose from.')).toBeNull();
    await userEvent.click(overlay.getByRole('button', { name: 'Try again' }));
    await expect(canvas.getByTestId('retries')).toHaveTextContent('1');
    await expect(overlay.getByRole('listbox')).toBeVisible();
  },
};

export const ComboboxNarrow: Story = {
  ...ComboboxDisabledOption,
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
};
