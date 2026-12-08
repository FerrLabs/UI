import { describe, expect, it } from 'vitest';
import { avatarInk } from './avatar-ink';

describe('avatarInk', () => {
  it.each(['#38bdf8', '#fbbf24', '#34d399', '#a78bfa', '#0ea5e9', '#fff'])(
    'puts dark ink on the light colour %s',
    (color) => {
      expect(avatarInk(color)).toBe('#101012');
    },
  );

  it.each(['#1e293b', '#000', '#4338ca', '#7f1d1d'])(
    'puts white ink on the dark colour %s',
    (color) => {
      expect(avatarInk(color)).toBe('#ffffff');
    },
  );

  it.each(['var(--acct-sky)', 'rgb(0, 0, 0)', 'red', ''])(
    'falls back to dark ink for the non hex value %j',
    (color) => {
      expect(avatarInk(color)).toBe('#101012');
    },
  );
});
