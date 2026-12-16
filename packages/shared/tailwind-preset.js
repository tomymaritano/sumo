// Tailwind preset with Sumo's design tokens, used by apps/mobile (NativeWind).
const tokens = require('./src/tokens.json');

const px = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, `${v}px`]));
const f = tokens.fonts;

/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: tokens.colors,
      borderRadius: px(tokens.radius),
      // Family names avoid font-bold/font-medium, which Tailwind uses for weight.
      fontFamily: {
        sans: [f.regular],
        'sans-medium': [f.medium],
        'sans-semibold': [f.semibold],
        'sans-bold': [f.bold],
        display: [f.display],
        'display-medium': [f.displayMedium],
        mono: [f.mono],
      },
    },
  },
};
