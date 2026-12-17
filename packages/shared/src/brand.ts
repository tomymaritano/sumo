// Sumo brand tokens, shared by the mobile app, Tailwind and the marketing site.
// tokens.json is the single source; edit values there.
import tokens from './tokens.json';

export const colors = tokens.colors;
/** Colors that change in dark mode; the rest stay the same. */
export const darkColors = tokens.dark;
export const radius = tokens.radius;
export const fontFamilies = tokens.fonts;

export type ColorName = keyof typeof colors;

// Logo geometry (96×96 viewBox): kettlebell handle and body.
export const logoPaths = {
  handle: 'M31 49V28a9 9 0 0 1 9-9h16a9 9 0 0 1 9 9v21',
  body: 'M30.6 80A25 25 0 1 1 65.4 80Z',
} as const;
