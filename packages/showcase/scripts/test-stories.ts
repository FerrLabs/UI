import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { configureAxe, getViolations, injectAxe } from 'axe-playwright';
import { chromium, type Browser, type CDPSession, type Page } from 'playwright';

type AxeConfig = NonNullable<Parameters<typeof configureAxe>[1]>;
type Violation = Awaited<ReturnType<typeof getViolations>>[number];

interface Viewport {
  readonly width: number;
  readonly height: number;
}

interface Emulation {
  readonly reducedMotion: boolean;
  readonly touch: boolean;
  readonly forcedColors: boolean;
}

interface ViewportOption {
  readonly styles: { readonly width: string; readonly height: string };
}

interface StoryParameters {
  readonly viewportOptions: Record<string, ViewportOption>;
  readonly viewportGlobal?: string;
  readonly emulate?: Partial<Emulation>;
  readonly a11yDisabled: boolean;
  readonly rules?: AxeConfig['rules'];
}

interface IndexEntry {
  readonly id: string;
  readonly type: string;
  readonly tags?: readonly string[];
}

interface PreparedStory {
  readonly parameters: {
    readonly viewport?: { readonly options?: Record<string, ViewportOption> };
    readonly emulate?: Partial<Emulation>;
    readonly a11y?: {
      readonly disable?: boolean;
      readonly config?: { readonly rules?: AxeConfig['rules'] };
    };
  };
  readonly storyGlobals: { readonly viewport?: { readonly value?: string } };
}

interface Channel {
  on(event: string, listener: (payload: unknown) => void): void;
  emit(event: string, payload: unknown): void;
}

interface StoryRun {
  done: boolean;
  readonly errors: string[];
}

interface PreviewWindow {
  readonly __storyRun: StoryRun;
  readonly __STORYBOOK_ADDONS_CHANNEL__?: Channel;
  readonly __STORYBOOK_PREVIEW__?: {
    readonly storyStoreValue?: { loadStory(args: { storyId: string }): Promise<PreparedStory> };
  };
}

interface Preview {
  readonly page: Page;
  readonly cdp: CDPSession;
}

const DEFAULT_VIEWPORT: Viewport = { width: 1280, height: 720 };

const { values } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://127.0.0.1:6006' },
    workers: { type: 'string', default: String(availableParallelism()) },
  },
});
const baseUrl = values.url.replace(/\/$/, '');
const workers = Math.max(1, Number.parseInt(values.workers, 10) || 1);

async function listStoryIds(): Promise<string[]> {
  const response = await fetch(`${baseUrl}/index.json`);
  if (!response.ok) throw new Error(`GET ${baseUrl}/index.json: ${response.status}`);
  const index = (await response.json()) as { entries: Record<string, IndexEntry> };
  return Object.values(index.entries)
    .filter((entry) => entry.type === 'story' && entry.tags?.includes('test'))
    .map((entry) => entry.id);
}

function captureStoryRun(): void {
  const run: StoryRun = { done: false, errors: [] };
  Object.defineProperty(window, '__storyRun', { value: run });
  const describe = (payload: unknown): string => {
    if (Array.isArray(payload)) return payload.map(describe).join('; ');
    if (payload && typeof payload === 'object') {
      const { message, title, description } = payload as Record<string, unknown>;
      return [message, title, description].filter(Boolean).join(': ');
    }
    return String(payload);
  };
  const failures: Record<string, string> = {
    storyErrored: 'Story errored',
    storyThrewException: 'Story threw',
    storyMissing: 'Story not found',
    playFunctionThrewException: 'Play function threw',
    unhandledErrorsWhilePlaying: 'Unhandled errors while playing',
  };
  let current: Channel | undefined;
  Object.defineProperty(globalThis, '__STORYBOOK_ADDONS_CHANNEL__', {
    configurable: true,
    get: () => current,
    set: (channel: Channel) => {
      if (channel === current) return;
      current = channel;
      for (const [event, label] of Object.entries(failures)) {
        channel.on(event, (payload) => run.errors.push(`${label}: ${describe(payload)}`));
      }
      channel.on('storyMissing', () => (run.done = true));
      channel.on('storyFinished', () => (run.done = true));
    },
  });
}

async function openPreview(browser: Browser): Promise<Preview> {
  const page = await browser.newPage({ viewport: DEFAULT_VIEWPORT });
  await page.addInitScript(captureStoryRun);
  await page.goto(`${baseUrl}/iframe.html`);
  await page.waitForFunction(
    () => (window as unknown as PreviewWindow).__STORYBOOK_PREVIEW__?.storyStoreValue !== undefined,
  );
  await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
  await injectAxe(page);
  return { page, cdp: await page.context().newCDPSession(page) };
}

function readParameters(page: Page, storyId: string): Promise<StoryParameters> {
  return page.evaluate(async (id) => {
    const store = (window as unknown as PreviewWindow).__STORYBOOK_PREVIEW__?.storyStoreValue;
    if (!store) throw new Error('Storybook preview is not ready');
    const { parameters, storyGlobals } = await store.loadStory({ storyId: id });
    return {
      viewportOptions: parameters.viewport?.options ?? {},
      viewportGlobal: storyGlobals.viewport?.value,
      emulate: parameters.emulate,
      a11yDisabled: parameters.a11y?.disable === true,
      rules: parameters.a11y?.config?.rules,
    };
  }, storyId);
}

function viewportOf(parameters: StoryParameters): Viewport {
  const selected = parameters.viewportGlobal
    ? parameters.viewportOptions[parameters.viewportGlobal]
    : undefined;
  if (!selected) return DEFAULT_VIEWPORT;
  return {
    width: Number.parseInt(selected.styles.width, 10),
    height: Number.parseInt(selected.styles.height, 10),
  };
}

async function emulate({ page, cdp }: Preview, wanted: Emulation): Promise<void> {
  await page.emulateMedia({
    reducedMotion: wanted.reducedMotion ? 'reduce' : 'no-preference',
    forcedColors: wanted.forcedColors ? 'active' : 'none',
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: wanted.touch });
  const applied = await page.evaluate(() => ({
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    touch: matchMedia('(pointer: coarse)').matches,
    forcedColors: matchMedia('(forced-colors: active)').matches,
  }));
  if (
    applied.reducedMotion !== wanted.reducedMotion ||
    applied.touch !== wanted.touch ||
    applied.forcedColors !== wanted.forcedColors
  ) {
    throw new Error(
      `Media emulation not applied: wanted ${JSON.stringify(wanted)}, got ${JSON.stringify(applied)}`,
    );
  }
}

async function renderStory(page: Page, storyId: string): Promise<void> {
  await page.evaluate((id) => {
    const { __storyRun: run, __STORYBOOK_ADDONS_CHANNEL__: channel } =
      window as unknown as PreviewWindow;
    run.done = false;
    run.errors.splice(0);
    channel?.emit('setCurrentStory', { storyId: id, viewMode: 'story' });
  }, storyId);
  await page.waitForFunction(() => (window as unknown as PreviewWindow).__storyRun.done);
  const errors = await page.evaluate(() => (window as unknown as PreviewWindow).__storyRun.errors);
  if (errors.length > 0) throw new Error(errors.join('\n  '));
}

function formatViolations(violations: Violation[]): string {
  return violations
    .map((violation) => {
      const targets = violation.nodes.map((node) => `    ${node.target.join(' ')}`).join('\n');
      return `  [${violation.impact}] ${violation.id}: ${violation.help}\n${targets}`;
    })
    .join('\n');
}

async function testStory(preview: Preview, storyId: string): Promise<string | undefined> {
  const { page } = preview;
  const parameters = await readParameters(page, storyId);
  await page.setViewportSize(viewportOf(parameters));
  await emulate(preview, {
    reducedMotion: parameters.emulate?.reducedMotion === true,
    touch: parameters.emulate?.touch === true,
    forcedColors: parameters.emulate?.forcedColors === true,
  });
  await renderStory(page, storyId);
  if (parameters.a11yDisabled) return undefined;
  await configureAxe(page, { rules: parameters.rules });
  const violations = await getViolations(page, '#storybook-root');
  return violations.length > 0 ? formatViolations(violations) : undefined;
}

async function main(): Promise<void> {
  const queue = await listStoryIds();
  const total = queue.length;
  const failures: string[] = [];
  const browser = await chromium.launch();
  const drain = async (preview: Preview): Promise<Preview> => {
    const storyId = queue.shift();
    if (!storyId) return preview;
    let next = preview;
    const failure = await testStory(preview, storyId).catch(async (error: unknown) => {
      await preview.page.close();
      next = await openPreview(browser);
      return `  ${error instanceof Error ? error.message : String(error)}`;
    });
    if (failure) {
      failures.push(`FAIL ${storyId}\n${failure}`);
      console.error(`FAIL ${storyId}`);
    }
    return drain(next);
  };
  const worker = async (): Promise<void> => {
    const preview = await drain(await openPreview(browser));
    await preview.page.close();
  };
  try {
    await Promise.all(Array.from({ length: workers }, worker));
  } finally {
    await browser.close();
  }
  for (const failure of failures) console.error(`\n${failure}`);
  console.log(`\n${total - failures.length} passed, ${failures.length} failed, ${total} stories`);
  if (failures.length > 0) process.exitCode = 1;
}

await main();
