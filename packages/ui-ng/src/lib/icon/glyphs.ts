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
  languages: stroke(
    `<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>`,
  ),
  github: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"/></svg>`,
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
