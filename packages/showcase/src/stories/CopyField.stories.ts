import { signal } from '@angular/core';
import { CopyFieldComponent, FieldComponent, SecretFieldComponent } from '@ferrlabs/ui-ng';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const URL = 'https://api.example.test/api/v1/orgs/acme/integrations/sonarqube/webhook/4f9a1c77d2b8';
const SECRET = 'placeholder-secret';

const meta: Meta = {
  title: 'Forms/Copy field',
  decorators: [
    moduleMetadata({ imports: [CopyFieldComponent, FieldComponent, SecretFieldComponent] }),
  ],
};

export default meta;
type Story = StoryObj;

function stubCopy(copy: (text: string) => boolean): void {
  Object.defineProperty(document, 'execCommand', {
    value: () => copy((document.activeElement as HTMLTextAreaElement).value),
    configurable: true,
  });
}

const FIELD = `
  <div style="max-width:420px">
    <flr-field label="Webhook URL" hint="Paste it in the URL field of the SonarQube webhook.">
      <flr-copy-field aria-label="Webhook URL" [value]="value" (copied)="copies.set(copies() + 1)" />
    </flr-field>
    <p data-testid="copies" style="margin-top:12px; font-size:12px">Copied {{ copies() }} times</p>
  </div>`;

function props(value = URL) {
  return { value, copies: signal(0) };
}

export const Default: Story = {
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Webhook URL' });
    await expect(value).toHaveValue(URL);
    await expect(value).toHaveAttribute('readonly');
    await expect(value).toHaveAccessibleDescription(/Paste it in the URL field/);
    await userEvent.tab();
    await expect(value).toHaveFocus();
    await expect(value.selectionStart).toBe(0);
    await expect(value.selectionEnd).toBe(URL.length);
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Copy Webhook URL' })).toHaveFocus();
    await waitFor(() => expect(value).toHaveClass('flr-value-box__input--clipped'));
    await expect(getComputedStyle(value).maskImage).toContain('linear-gradient');
  },
};

export const CopyFeedback: Story = {
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const written: string[] = [];
    stubCopy((text) => {
      written.push(text);
      return true;
    });
    const copy = canvas.getByRole('button', { name: 'Copy Webhook URL' });
    const region = canvasElement.ownerDocument.querySelector('.cdk-live-announcer-element');
    await userEvent.click(copy);
    await waitFor(() => expect(region).toHaveTextContent('Copied to clipboard.'));
    await expect(written).toEqual([URL]);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 1 times');
    await expect(canvasElement.querySelector('.flr-copy-icon--copied')).not.toBeNull();
    await expect(copy).toHaveFocus();
    await waitFor(() => expect(canvasElement.querySelector('.flr-copy-icon--copied')).toBeNull(), {
      timeout: 3000,
    });
  },
};

export const CopyFailed: Story = {
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    let refuse = true;
    stubCopy(() => !refuse);
    const copy = canvas.getByRole('button', { name: 'Copy Webhook URL' });
    await userEvent.click(copy);
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Could not copy. Select the value and copy it yourself.',
    );
    const value = canvas.getByRole('textbox', { name: 'Webhook URL' });
    await expect(value).toHaveAccessibleDescription(/Could not copy/);
    await expect(value).toHaveAccessibleDescription(/Paste it in the URL field/);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 0 times');
    await expect(canvasElement.querySelector('.flr-copy-icon--copied')).toBeNull();

    refuse = false;
    await userEvent.click(copy);
    await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());
    await expect(value).not.toHaveAccessibleDescription(/Could not copy/);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 1 times');
  },
};

export const Empty: Story = {
  render: () => ({ props: props(''), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const written: string[] = [];
    stubCopy((text) => {
      written.push(text);
      return true;
    });
    const copy = canvas.getByRole('button', { name: 'Copy Webhook URL' });
    await expect(copy).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(copy);
    await expect(written).toEqual([]);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 0 times');
  },
};

export const NextToSecretField: Story = {
  render: () => ({
    props: { url: URL, secret: SECRET },
    template: `
      <div style="max-width:560px; display:grid; gap:12px">
        <flr-field label="Paste this URL">
          <flr-copy-field aria-label="Webhook URL" [value]="url" />
        </flr-field>
        <flr-field label="Paste this secret" hint="Copy works without showing the secret.">
          <flr-secret-field aria-label="Webhook secret" [value]="secret" />
        </flr-field>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const [urlBox, secretBox] = canvasElement.querySelectorAll<HTMLElement>('.flr-value-box');
    const url = urlBox.getBoundingClientRect();
    const secret = secretBox.getBoundingClientRect();
    await expect(url.height).toBe(secret.height);
    await expect(url.left).toBe(secret.left);
    await expect(url.width).toBe(secret.width);
    const canvas = within(canvasElement);
    const urlCopy = canvas
      .getByRole('button', { name: 'Copy Webhook URL' })
      .getBoundingClientRect();
    const secretCopy = canvas
      .getByRole('button', { name: 'Copy Webhook secret' })
      .getBoundingClientRect();
    await expect(urlCopy.left).toBe(secretCopy.left);
    await expect(urlCopy.width).toBe(secretCopy.width);
    await expect(urlCopy.height).toBe(secretCopy.height);
  },
};

export const Narrow: Story = {
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
  parameters: { emulate: { touch: true } },
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Webhook URL' });
    await expect(value.scrollWidth).toBeGreaterThan(value.clientWidth);
    await waitFor(() => expect(value).toHaveClass('flr-value-box__input--clipped'));
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
    const copy = canvas.getByRole('button', { name: 'Copy Webhook URL' }).getBoundingClientRect();
    await expect(copy.width).toBeGreaterThanOrEqual(44);
    await expect(copy.height).toBeGreaterThanOrEqual(44);
  },
};
