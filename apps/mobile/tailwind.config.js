/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset'), require('@sumo/shared/tailwind-preset')],
  // The app has a single light theme. 'class' also avoids NativeWind's web
  // dev runtime throwing when it tries to sync the 'media' color scheme.
  darkMode: 'class',
};
