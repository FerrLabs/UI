import { describe, expect, it } from 'vitest';
import { resizeMotion, type ListDetailResize } from './list-detail-motion';

const FADE = [{ opacity: 0 }, { opacity: 1 }];

const resize = (overrides: Partial<ListDetailResize>): ListDetailResize => ({
  first: 400,
  last: 0,
  listHidden: true,
  reducedMotion: false,
  ...overrides,
});

describe('resizeMotion', () => {
  it('slides the panel from its previous edge without scaling it', () => {
    const motion = resizeMotion(resize({}));
    expect(motion?.aside).toEqual([
      { transform: 'translateX(400px)', zIndex: 2 },
      { transform: 'none', zIndex: 2 },
    ]);
    expect(motion?.options.duration).toBeGreaterThanOrEqual(200);
    expect(motion?.options.duration).toBeLessThanOrEqual(300);
  });

  it('keeps the hidden list in place under the panel for the whole slide', () => {
    const list = resizeMotion(resize({}))?.list;
    expect(list).toHaveLength(2);
    expect(list?.[0]).toEqual(list?.[1]);
    expect(list?.[0]).toMatchObject({ display: 'flex', position: 'absolute', width: '400px' });
  });

  it('leaves the list alone while the panel uncovers it', () => {
    const motion = resizeMotion(resize({ first: 0, last: 400, listHidden: false }));
    expect(motion?.aside[0]).toMatchObject({ transform: 'translateX(-400px)' });
    expect(motion?.list).toBeNull();
  });

  it('sizes the held list from the distance, whichever side the panel sits on', () => {
    const list = resizeMotion(resize({ first: 600, last: 1000 }))?.list;
    expect(list?.[0]).toMatchObject({ width: '400px' });
  });

  it('stays still when the edge did not move', () => {
    expect(resizeMotion(resize({ first: 0 }))).toBeNull();
    expect(resizeMotion(resize({ first: 0, reducedMotion: true }))).toBeNull();
  });

  it('fades without moving under reduced motion', () => {
    const motion = resizeMotion(resize({ reducedMotion: true }));
    expect(motion?.aside).toEqual(FADE);
    expect(motion?.list).toEqual(FADE);
  });

  it('fades when the second pane appears or goes away', () => {
    expect(resizeMotion(resize({ first: null }))?.aside).toEqual(FADE);
    expect(resizeMotion(resize({ last: null }))?.list).toEqual(FADE);
  });
});
