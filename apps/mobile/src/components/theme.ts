// Design tokens for JS-side styling (SVG, charts, native props).
// Layout and components use Tailwind classes from the same tokens.
import {useEffect, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {colorScheme, useColorScheme, vars} from 'nativewind';
import {colors, darkColors, fontFamilies, radius} from '@sumo/shared';

export {colors, radius};
export const fonts = fontFamilies;

export type Palette = typeof colors;
const dark: Palette = {...colors, ...darkColors};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const toVars = (p: Palette) =>
  vars(
    Object.fromEntries(
      Object.keys(darkColors).map((k) => [`--c-${k}`, rgb(p[k as keyof Palette])]),
    ),
  );

/** CSS variables for the themed colors; set on the root view and on modals. */
export const themeVars = {light: toVars(colors), dark: toVars(dark)};

/** Current scheme ('light' | 'dark') and its resolved colors for JS styling. */
export function useTheme() {
  const {colorScheme: scheme} = useColorScheme();
  const isDark = scheme === 'dark';
  return {isDark, palette: isDark ? dark : colors, vars: isDark ? themeVars.dark : themeVars.light};
}

export type Appearance = 'system' | 'light' | 'dark';
const KEY = 'sumo.appearance';
let current: Appearance = 'system';
const listeners = new Set<(a: Appearance) => void>();

/** Loads the saved appearance once at startup. */
export async function loadAppearance() {
  try {
    const saved = (await AsyncStorage.getItem(KEY)) as Appearance | null;
    if (saved === 'light' || saved === 'dark' || saved === 'system') current = saved;
  } catch {
    // keep the default
  }
  colorScheme.set(current);
  listeners.forEach((l) => l(current));
}

export function setAppearance(a: Appearance) {
  current = a;
  colorScheme.set(a);
  listeners.forEach((l) => l(a));
  void AsyncStorage.setItem(KEY, a).catch(() => undefined);
}

export function useAppearance(): [Appearance, (a: Appearance) => void] {
  const [value, setValue] = useState(current);
  useEffect(() => {
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return [value, setAppearance];
}
