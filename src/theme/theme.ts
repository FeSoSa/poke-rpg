import { Platform } from 'react-native';

export const Colors = {
  bg: '#09090b',
  surface: '#18181b',
  card: '#27272a',
  border: '#3f3f46',
  text: '#fafafa',
  muted: '#a1a1aa',
  faint: '#52525b',

  // Pokéball accent: saturated red, same structural role as
  // essentia-player's ember/lime accent.
  accent: '#EE1515',
  accentDim: 'rgba(238, 21, 21, 0.1)',
  accentGlow: '#ff4d4d',
  dangerDim: 'rgba(238, 21, 21, 0.08)',

  white: '#ffffff',

  hp: '#4ade80',
  hpLow: '#EE1515',
  energy: '#3b82f6',
  gold: '#d4a84e',
  danger: '#EE1515',
  success: '#4ade80',
};

const sans = Platform.OS === 'ios' ? 'System' : 'sans-serif';
const sansMd = Platform.OS === 'ios' ? 'System' : 'sans-serif-medium';

export const Fonts = {
  title: sansMd,
  titleRegular: sans,
  body: sans,
  bodySemiBold: sansMd,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const Radius = {
  sm: 4,
  md: 8,
  lg: 12,
  full: 999,
};

export const SIDEBAR_WIDTH = 64;
