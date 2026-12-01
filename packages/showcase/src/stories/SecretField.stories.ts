import { signal } from '@angular/core';
import { FieldComponent, SecretFieldComponent } from '@ferrlabs/ui-ng';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const SECRET = 'whsec_4f9a1c77d2b84e0f9c3a6d51e7b2a0c94f9a1c77d2b84e0f';

const meta: Meta = {
  title: 'Forms/Secret field',
  decorators: [moduleMetadata({ imports: [FieldComponent, SecretFieldComponent] })],
};

export default meta;
type Story = StoryObj;

function stubClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
}

const FIELD = `
  <div style="max-width:420px">
    <flr-field label="Webhook secret" hint="Paste it in the Secret field of the SonarQube webhook.">
      <flr-secret-field
        aria-label="Webhook secret"
        [value]="value"
        [revealSeconds]="seconds"
        (copied)="copies.set(copies() + 1)"
      />
    </flr-field>
    <p data-testid="copies" style="margin-top:12px; font-size:12px">Copied {{ copies() }} times</p>
  </div>`;

function props(seconds = 30) {
  return { value: SECRET, seconds, copies: signal(0) };
}

export const Masked: Story = {
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole('textbox', { name: 'Webhook secret' });
    await expect(value).toHaveValue('');
    await expect(value).toHaveAttribute('readonly');
    await expect(value).toHaveAccessibleDescription(/Hidden\. Use Show to read it/);
    await expect(value).toHaveAccessibleDescription(/Paste it in the Secret field/);
    await expect(canvasElement).not.toHaveTextContent(SECRET);
    await expect(canvas.getByRole('button', { name: 'Show Webhook secret' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Copy Webhook secret' })).toBeVisible();
  },
};

export const Revealed: Story = {
  render: () => ({ props: props(0), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole('textbox', { name: 'Webhook secret' });
    await userEvent.tab();
    await expect(value).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Show Webhook secret' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(value).toHaveValue(SECRET);
    const hide = canvas.getByRole('button', { name: 'Hide Webhook secret' });
    await expect(hide).toHaveFocus();
    await expect(hide).toHaveTextContent(/^\s*Hide\s*$/);
    await expect(canvas.getByRole('status')).toHaveTextContent('Shown.');
    await expect(value).not.toHaveAccessibleDescription(/Hidden/);
    await userEvent.tab({ shift: true });
    await expect(value).toHaveFocus();
    await expect((value as HTMLInputElement).selectionEnd).toBe(SECRET.length);
    await userEvent.tab();
    await userEvent.keyboard(' ');
    await expect(value).toHaveValue('');
    await expect(canvas.getByRole('status')).toHaveTextContent('Hidden.');
    await userEvent.keyboard(' ');
    await expect(value).toHaveValue(SECRET);
  },
};

export const AutoRemask: Story = {
  render: () => ({ props: props(2), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole('textbox', { name: 'Webhook secret' });
    await userEvent.click(canvas.getByRole('button', { name: 'Show Webhook secret' }));
    await expect(value).toHaveValue(SECRET);
    await expect(canvas.getByRole('status')).toHaveTextContent('Shown. Hides again in 2 seconds.');
    await expect(canvasElement.querySelector('.flr-secret__count')).toHaveTextContent('2 s');
    await waitFor(() => expect(value).toHaveValue(''), { timeout: 4000 });
    await expect(canvas.getByRole('button', { name: 'Show Webhook secret' })).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent('Hidden.');
  },
};

export const CopyFeedback: Story = {
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const written: string[] = [];
    stubClipboard(async (text) => {
      written.push(text);
    });
    await userEvent.click(canvas.getByRole('button', { name: 'Copy Webhook secret' }));
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('Copied to clipboard.'),
    );
    await expect(written).toEqual([SECRET]);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 1 times');
    await expect(canvas.getByRole('textbox', { name: 'Webhook secret' })).toHaveValue('');
    await expect(canvasElement.querySelector('.flr-copy-icon--copied')).not.toBeNull();
  },
};

export const CopyFailed: Story = {
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    stubClipboard(() => Promise.reject(new Error('denied')));
    await userEvent.click(canvas.getByRole('button', { name: 'Copy Webhook secret' }));
    const alert = await canvas.findByRole('alert');
    await expect(alert).toHaveTextContent('Could not copy.');
    await expect(
      canvas.getByRole('textbox', { name: 'Webhook secret' }),
    ).toHaveAccessibleDescription(/Could not copy/);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 0 times');
  },
};

export const LoadedOnDemand: Story = {
  render: () => {
    const value = signal<string | null>(null);
    const error = signal<string | null>(null);
    const fail = signal(true);
    const load = () => {
      error.set(null);
      setTimeout(() => {
        if (fail()) error.set('Could not load the secret. Try again.');
        else value.set(SECRET);
        fail.set(false);
      }, 300);
    };
    return {
      props: { value, error, load, forget: (shown: boolean) => !shown && value.set(null) },
      template: `
        <div style="max-width:420px">
          <flr-field label="Webhook secret">
            <flr-secret-field
              aria-label="Webhook secret"
              [value]="value()"
              [error]="error()"
              (valueRequest)="load()"
              (revealedChange)="forget($event)"
            />
          </flr-field>
        </div>`,
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole('textbox', { name: 'Webhook secret' });
    const toggle = canvas.getByRole('button', { name: 'Show Webhook secret' });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-busy', 'true');
    await expect(toggle).toHaveTextContent('Loading…');
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Could not load the secret.');
    await expect(toggle).not.toHaveAttribute('aria-busy');
    await userEvent.click(toggle);
    await waitFor(() => expect(value).toHaveValue(SECRET));
    await expect(canvas.queryByRole('alert')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Hide Webhook secret' }));
    await expect(value).toHaveValue('');
  },
};

export const Narrow: Story = {
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show Webhook secret' }));
    const value = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Webhook secret' });
    await expect(value.scrollWidth).toBeGreaterThan(value.clientWidth);
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
    for (const button of canvas.getAllByRole('button')) {
      const box = button.getBoundingClientRect();
      await expect(box.width).toBeGreaterThanOrEqual(44);
      await expect(box.height).toBeGreaterThanOrEqual(44);
    }
  },
};
