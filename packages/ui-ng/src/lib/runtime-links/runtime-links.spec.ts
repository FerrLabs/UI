import { afterEach, describe, expect, it } from 'vitest';
import { isTrustedIconMarkup } from '../icon/icon-markup';
import {
  accountUrl,
  brandApps,
  marketingUrl,
  orgCreateUrl,
  readRuntimeEnv,
  runtimeUrl,
  userMenuItems,
} from './runtime-links';

describe('runtimeUrl', () => {
  it.each([undefined, '', '   '])('returns null for %j', (value) => {
    expect(runtimeUrl(value)).toBeNull();
  });

  it('trims whitespace and trailing slashes only', () => {
    expect(runtimeUrl('  https://a.test/path//  ')).toBe('https://a.test/path');
    expect(runtimeUrl('https://a.test/a/b')).toBe('https://a.test/a/b');
  });
});

describe('readRuntimeEnv', () => {
  afterEach(() => {
    delete (globalThis as { __ENV?: unknown }).__ENV;
  });

  it('returns an empty object without a global __ENV', () => {
    expect(readRuntimeEnv()).toEqual({});
  });

  it('returns the global __ENV and feeds the default parameters', () => {
    (globalThis as { __ENV?: unknown }).__ENV = {
      accountUrl: 'https://acc.test/',
      marketingUrl: 'https://m.test//',
    };
    expect(accountUrl()).toBe('https://acc.test');
    expect(marketingUrl()).toBe('https://m.test');
    expect(orgCreateUrl()).toBe('https://acc.test/onboarding/org-create');
    expect(userMenuItems().map((i) => i.id)).toEqual(['profile', 'prefs', 'signout']);
    expect(brandApps()).toEqual([]);
  });
});

describe('orgCreateUrl', () => {
  it('is null without an account url', () => {
    expect(orgCreateUrl({})).toBeNull();
    expect(orgCreateUrl({ accountUrl: ' ' })).toBeNull();
  });
});

describe('brandApps', () => {
  it('includes only configured apps, in product then tool order, with normalised hrefs', () => {
    const apps = brandApps({
      env: {
        apps: {
          storybook: 'https://sb.test/',
          ferrtrack: 'https://track.test//',
          ferrlabs: 'https://labs.test',
          ferrvault: '  ',
        },
      },
    });
    expect(apps.map((a) => [a.id, a.href])).toEqual([
      ['ferrlabs', 'https://labs.test'],
      ['ferrtrack', 'https://track.test'],
      ['storybook', 'https://sb.test'],
    ]);
  });

  it('lists FerrMail only where the deployment configures its url', () => {
    const ids = (apps: Record<string, string>) => brandApps({ env: { apps } }).map((a) => a.id);
    expect(ids({ ferrlabs: 'https://labs.test', ferrtrack: 'https://track.test' })).toEqual([
      'ferrlabs',
      'ferrtrack',
    ]);
    expect(ids({ ferrlabs: 'https://labs.test', ferrmail: '  ' })).toEqual(['ferrlabs']);
    expect(
      brandApps({
        env: { apps: { ferrmail: 'https://mail.test/', storybook: 'https://sb.test' } },
      }),
    ).toEqual([
      { id: 'ferrmail', label: 'FerrMail', accent: '#0ea5e9', href: 'https://mail.test' },
      expect.objectContaining({ id: 'storybook' }),
    ]);
  });

  it('lists Teams after the products and Admin first under Tools on an internal deployment', () => {
    const apps = brandApps({
      env: {
        apps: {
          storybook: 'https://sb.test',
          admin: 'https://admin.test/',
          teams: 'https://teams.test/',
          ferrmail: 'https://mail.test',
          ferrlabs: 'https://labs.test',
        },
      },
    });
    expect(apps.map((a) => a.id)).toEqual(['ferrlabs', 'ferrmail', 'teams', 'admin', 'storybook']);
    expect(apps.slice(2, 4)).toEqual([
      { id: 'teams', label: 'Teams', accent: '#64748b', href: 'https://teams.test' },
      {
        id: 'admin',
        label: 'Admin',
        accent: '#e11d48',
        section: 'Tools',
        href: 'https://admin.test',
      },
    ]);
  });

  it('keeps Teams and Admin out of a deployment that leaves their urls unset or empty', () => {
    const publicApps = {
      ferrlabs: 'https://app.ferrlabs.com',
      ferrgrowth: 'https://app.ferrgrowth.com',
      ferrfleet: 'https://app.ferrfleet.com',
      ferrtrack: 'https://app.ferrtrack.com',
      ferrvault: 'https://app.ferrvault.com',
    };
    const expected = Object.keys(publicApps);
    expect(brandApps({ env: { apps: publicApps } }).map((a) => a.id)).toEqual(expected);
    expect(
      brandApps({ env: { apps: { ...publicApps, teams: '', admin: '  ' } } }).map((a) => a.id),
    ).toEqual(expected);
  });

  it('opens Admin in the same tab, unlike Storybook', () => {
    const [admin, storybook] = brandApps({
      env: { apps: { admin: 'https://admin.test', storybook: 'https://sb.test' } },
    });
    expect(admin.newTab).toBeUndefined();
    expect(storybook.newTab).toBe(true);
  });

  it('marks tools with a section and new tab', () => {
    const [storybook] = brandApps({ env: { apps: { storybook: 'https://sb.test' } } });
    expect(storybook).toMatchObject({ section: 'Tools', newTab: true });
  });

  it('returns nothing when no apps are configured', () => {
    expect(brandApps({ env: {} })).toEqual([]);
  });
});

describe('userMenuItems', () => {
  it('has only a sign out item without account url, and no separator', () => {
    expect(userMenuItems({ env: {} })).toEqual([
      { id: 'signout', label: 'Sign out', danger: true, separatorAbove: false },
    ]);
  });

  it('adds profile and prefs links under the normalised account url', () => {
    const items = userMenuItems({ env: { accountUrl: 'https://acc.test/' } });
    expect(items.map((i) => [i.id, i.href])).toEqual([
      ['profile', 'https://acc.test/profile'],
      ['prefs', 'https://acc.test/prefs'],
      ['signout', undefined],
    ]);
    expect(items.at(-1)?.separatorAbove).toBe(true);
  });

  it('gives the default rows icon markup the user menu renders as SVG', () => {
    const [profile, prefs] = userMenuItems({ env: { accountUrl: 'https://acc.test' } });
    expect(isTrustedIconMarkup(profile.icon)).toBe(true);
    expect(isTrustedIconMarkup(prefs.icon)).toBe(true);
    expect(profile.icon).not.toBe(prefs.icon);
  });

  it('inserts extra items before sign out and separates sign out when only extras exist', () => {
    const extra = [{ id: 'x', label: 'X' }];
    const items = userMenuItems({ extra, env: {} });
    expect(items.map((i) => i.id)).toEqual(['x', 'signout']);
    expect(items[1].separatorAbove).toBe(true);
  });

  it('ignores an empty extra list', () => {
    expect(userMenuItems({ extra: [], env: {} }).map((i) => i.id)).toEqual(['signout']);
  });
});
