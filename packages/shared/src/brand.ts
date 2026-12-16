// Sumo brand tokens, shared by the mobile app and the marketing site.
export const colors = {
  forest: '#1F3D2B',
  forestDeep: '#14261B',
  lime: '#D6E89C',
  limeStrong: '#AFC76A',
  limeSoft: '#E7EDCF',
  warm: '#F6F3EA',
  surface: '#FBFAF5',
  paper: '#FFFFFF',
  border: '#E2DFD2',
  borderStrong: '#C9CDBB',
  track: '#E4E6D6',
  muted: '#4A6152',
  body: '#2C4535',
  onForest: '#DCE3D6',
  warning: '#8B3528',
} as const;

export type ColorName = keyof typeof colors;

// Logo geometry (96×96 viewBox): kettlebell handle and body.
export const logoPaths = {
  handle: 'M31 49V28a9 9 0 0 1 9-9h16a9 9 0 0 1 9 9v21',
  body: 'M30.6 80A25 25 0 1 1 65.4 80Z',
} as const;
