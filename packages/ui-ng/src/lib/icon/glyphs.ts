const stroke = (paths: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

const RING = `<circle cx="12" cy="12" r="8.5"/>`;

export const GLYPHS = {
  sun: stroke(
    `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
  ),
  moon: stroke(`<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>`),
  monitor: stroke(
    `<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8.5 20.5h7"/><path d="M12 17v3.5"/>`,
  ),
  globe: stroke(
    `<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z"/>`,
  ),
  chevronRight: stroke(`<path d="m9.5 6 6 6-6 6"/>`),
  chevronLeft: stroke(`<path d="m14.5 6-6 6 6 6"/>`),
  check: stroke(`<path d="m5 12.5 4.5 4.5L19 7.5"/>`),
  gripVertical: stroke(
    `<circle cx="9" cy="6" r="0.875"/><circle cx="9" cy="12" r="0.875"/><circle cx="9" cy="18" r="0.875"/><circle cx="15" cy="6" r="0.875"/><circle cx="15" cy="12" r="0.875"/><circle cx="15" cy="18" r="0.875"/>`,
  ),
  chevronDown: stroke(`<path d="m6 9.5 6 6 6-6"/>`),
  arrowRight: stroke(
    `<g class="fi-nx"><path d="M4.5 12h15"/><path d="m13 5.5 6.5 6.5-6.5 6.5"/></g>`,
  ),
  arrowUp: stroke(`<path d="M12 19.5v-15"/><path d="M5.5 11 12 4.5l6.5 6.5"/>`),
  arrowDown: stroke(`<path d="M12 4.5v15"/><path d="m5.5 13 6.5 6.5 6.5-6.5"/>`),
  externalLink: stroke(
    `<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5 11 13"/><path d="M18.5 14v4.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2H10"/>`,
  ),
  close: stroke(`<path d="m6 6 12 12"/><path d="M18 6 6 18"/>`),
  plus: stroke(`<path d="M12 5.5v13"/><path d="M5.5 12h13"/>`),
  minus: stroke(`<path d="M5.5 12h13"/>`),
  info: stroke(`${RING}<path d="M12 11v5.5"/><path d="M12 7.5h.01"/>`),
  incidents: stroke(
    `<path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path class="fi-blink" d="M12 9v4"/><path class="fi-blink" d="M12 17h.01"/>`,
  ),
  profile: stroke(`<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>`),
  prefs: stroke(
    `<path d="M4 7h9"/><path d="M17 7h3"/><circle class="fi-nx" cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle class="fi-nxb" cx="9" cy="17" r="2"/>`,
  ),
} as const;

export type GlyphName = keyof typeof GLYPHS;

export const GLYPHS_16 = Object.fromEntries(
  Object.entries(GLYPHS).map(([name, markup]) => [
    name,
    markup.replace('<svg ', '<svg width="16" height="16" '),
  ]),
) as Record<GlyphName, string>;
