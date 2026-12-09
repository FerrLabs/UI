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

function stubCopy(copy: (text: string) => boolean): void {
  Object.defineProperty(document, 'execCommand', {
    value: () => copy((document.activeElement as HTMLTextAreaElement).value),
    configurable: true,
  });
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

function status(canvasElement: HTMLElement): HTMLElement {
  return canvasElement.ownerDocument.querySelector('.cdk-live-announcer-element') as HTMLElement;
}

function visibleFace(button: HTMLElement): string {
  return [...button.querySelectorAll<HTMLElement>('.flr-secret__face')]
    .filter((face) => getComputedStyle(face).visibility === 'visible')
    .map((face) => face.textContent?.trim())
    .join('|');
}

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
    const mask = canvasElement.querySelector<HTMLElement>('.flr-secret__mask');
    await expect(mask?.textContent?.trim()).not.toBe('');
    const box = canvasElement.querySelector<HTMLElement>('.flr-value-box');
    const controlHeight = Number.parseFloat(
      getComputedStyle(canvasElement).getPropertyValue('--control-height'),
    );
    await expect(box?.getBoundingClientRect().height).toBe(controlHeight);
  },
};

export const ForcedColors: Story = {
  parameters: { emulate: { forcedColors: true } },
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    await expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    const mask = canvasElement.querySelector<HTMLElement>('.flr-secret__mask');
    await expect(mask).not.toBeNull();
    await expect(mask?.textContent?.trim().length).toBeGreaterThan(0);
    await expect(mask?.getBoundingClientRect().width).toBeGreaterThan(40);
    const probe = canvasElement.ownerDocument.createElement('span');
    probe.style.color = 'CanvasText';
    canvasElement.append(probe);
    const canvasText = getComputedStyle(probe).color;
    probe.remove();
    await expect(getComputedStyle(mask as HTMLElement).color).toBe(canvasText);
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
    await expect(visibleFace(hide)).toBe('Hide');
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Shown.'));
    await expect(value).not.toHaveAccessibleDescription(/Hidden/);
    await userEvent.tab({ shift: true });
    await expect(value).toHaveFocus();
    await expect((value as HTMLInputElement).selectionEnd).toBe(SECRET.length);
    await userEvent.tab();
    await userEvent.keyboard(' ');
    await expect(value).toHaveValue('');
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Hidden.'));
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
    await expect(canvasElement.querySelector('.flr-secret__count')).toHaveTextContent('2 s');
    await waitFor(() =>
      expect(status(canvasElement)).toHaveTextContent('Shown. Hides again in 2 seconds.'),
    );
    await waitFor(() => expect(value).toHaveValue(''), { timeout: 4000 });
    await expect(canvas.getByRole('button', { name: 'Show Webhook secret' })).toBeVisible();
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Hidden.'));
  },
};

export const StaysShownWhileReading: Story = {
  render: () => ({ props: props(1), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Webhook secret' });
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await userEvent.tab({ shift: true });
    await expect(value).toHaveFocus();
    await expect(value).toHaveAccessibleDescription(/Stays shown while this field has focus/);
    await new Promise((resolve) => setTimeout(resolve, 2200));
    await expect(value).toHaveValue(SECRET);
    await expect(value.selectionStart).toBe(0);
    await expect(value.selectionEnd).toBe(SECRET.length);
    await expect(
      getComputedStyle(canvasElement.querySelector('.flr-secret__count') as HTMLElement).visibility,
    ).toBe('hidden');
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Hide Webhook secret' })).toHaveFocus();
    await waitFor(() => expect(value).toHaveValue(''), { timeout: 3000 });
  },
};

export const HiddenTab: Story = {
  render: () => ({ props: props(0), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = canvasElement.ownerDocument;
    const value = canvas.getByRole('textbox', { name: 'Webhook secret' });
    await userEvent.click(canvas.getByRole('button', { name: 'Show Webhook secret' }));
    await expect(value).toHaveValue(SECRET);
    page.defaultView?.dispatchEvent(new Event('blur'));
    await expect(value).toHaveValue(SECRET);
    Object.defineProperty(page, 'visibilityState', { value: 'hidden', configurable: true });
    try {
      page.dispatchEvent(new Event('visibilitychange'));
      await waitFor(() => expect(value).toHaveValue(''));
    } finally {
      Reflect.deleteProperty(page, 'visibilityState');
    }
    await expect(canvas.getByRole('button', { name: 'Show Webhook secret' })).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Show Webhook secret' }));
    await expect(value).toHaveValue(SECRET);
    page.defaultView?.dispatchEvent(new Event('pagehide'));
    await waitFor(() => expect(value).toHaveValue(''));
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
    const copy = canvas.getByRole('button', { name: 'Copy Webhook secret' });
    const region = status(canvasElement);
    await userEvent.click(copy);
    await waitFor(() => expect(region).toHaveTextContent('Copied to clipboard.'));
    await expect(written).toEqual([SECRET]);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 1 times');
    await expect(canvas.getByRole('textbox', { name: 'Webhook secret' })).toHaveValue('');
    await expect(canvasElement.querySelector('.flr-copy-icon--copied')).not.toBeNull();

    const texts: string[] = [];
    const observer = new MutationObserver(() => texts.push(region.textContent?.trim() ?? ''));
    observer.observe(region, { childList: true, characterData: true, subtree: true });
    await userEvent.click(copy);
    await waitFor(() => expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 2 times'));
    await waitFor(() => expect(texts).toEqual(['', 'Copied to clipboard.']));
    observer.disconnect();
  },
};

export const CopyFailed: Story = {
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    stubCopy(() => false);
    await userEvent.click(canvas.getByRole('button', { name: 'Copy Webhook secret' }));
    const alert = await canvas.findByRole('alert');
    await expect(alert).toHaveTextContent(
      'Could not copy. Show the value, then select it and copy it yourself.',
    );
    const value = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Webhook secret' });
    await expect(value).toHaveAccessibleDescription(/Could not copy/);
    await expect(canvas.getByTestId('copies')).toHaveTextContent('Copied 0 times');
    await expect(value).toHaveValue('');
    await expect(canvasElement).not.toHaveTextContent(SECRET);
    await expect(canvasElement.querySelector('.flr-secret__count')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Copy Webhook secret' })).toHaveFocus();

    await userEvent.click(canvas.getByRole('button', { name: 'Show Webhook secret' }));
    await expect(value).toHaveValue(SECRET);
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Hide Webhook secret' })).toHaveFocus();
    await expect(canvasElement.querySelector('.flr-secret__count')).toHaveTextContent('30 s');

    await userEvent.click(canvas.getByRole('button', { name: 'Copy Webhook secret' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Could not copy.');
    await expect(value).not.toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Hide Webhook secret' }));
    await expect(value).toHaveValue('');
    await expect(canvas.queryByRole('alert')).toBeNull();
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
    const copy = canvas.getByRole('button', { name: 'Copy Webhook secret' });
    const idleWidth = toggle.getBoundingClientRect().width;
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-busy', 'true');
    await expect(copy).not.toHaveAttribute('aria-busy');
    await expect(toggle).toHaveAccessibleName('Show Webhook secret');
    await expect(visibleFace(toggle)).toBe('');
    await expect(toggle.getBoundingClientRect().width).toBe(idleWidth);
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Loading…'));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Could not load the secret.');
    await expect(toggle).not.toHaveAttribute('aria-busy');
    await userEvent.click(toggle);
    await waitFor(() => expect(value).toHaveValue(SECRET));
    await expect(toggle.getBoundingClientRect().width).toBe(idleWidth);
    await expect(canvas.queryByRole('alert')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Hide Webhook secret' }));
    await expect(value).toHaveValue('');
  },
};

export const CopyOnDemand: Story = {
  render: () => {
    const value = signal<string | null>(null);
    return {
      props: { value, load: () => setTimeout(() => value.set(SECRET), 300) },
      template: `
        <div style="max-width:420px">
          <flr-field label="Webhook secret">
            <flr-secret-field aria-label="Webhook secret" [value]="value()" (valueRequest)="load()" />
          </flr-field>
        </div>`,
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const written: string[] = [];
    stubCopy((text) => {
      written.push(text);
      return true;
    });
    const toggle = canvas.getByRole('button', { name: 'Show Webhook secret' });
    const copy = canvas.getByRole('button', { name: 'Copy Webhook secret' });
    await userEvent.click(copy);
    await expect(copy).toHaveAttribute('aria-busy', 'true');
    await expect(toggle).not.toHaveAttribute('aria-busy');
    await expect(visibleFace(toggle)).toBe('Show');
    await expect(copy.querySelector('flr-spinner')).not.toBeNull();
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Loading…'));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Copied to clipboard.'));
    await expect(written).toEqual([SECRET]);
    await expect(copy).not.toHaveAttribute('aria-busy');
    await expect(canvas.getByRole('textbox', { name: 'Webhook secret' })).toHaveValue('');
  },
};

export const Narrow: Story = {
  globals: { viewport: { value: 'phoneNarrow', isRotated: false } },
  parameters: { emulate: { touch: true } },
  render: () => ({ props: props(), template: FIELD }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show Webhook secret' }));
    const value = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Webhook secret' });
    await expect(value.scrollWidth).toBeGreaterThan(value.clientWidth);
    await waitFor(() => expect(value).toHaveClass('flr-value-box__input--clipped'));
    await expect(getComputedStyle(value).maskImage).toContain('linear-gradient');
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
    for (const button of canvas.getAllByRole('button')) {
      const box = button.getBoundingClientRect();
      await expect(box.width).toBeGreaterThanOrEqual(44);
      await expect(box.height).toBeGreaterThanOrEqual(44);
    }
  },
};
