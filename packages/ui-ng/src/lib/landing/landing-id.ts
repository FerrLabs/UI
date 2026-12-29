let nextId = 0;

export const landingTitleId = (section: string): string =>
  `flr-landing-${section}-title-${nextId++}`;
