import { Platform } from 'react-native';

export const COLORS = {
  // Core palette from design spec & reference screens
  bg: '#FAF8F3',
  bgWarm: '#F5F0E6',
  card: '#FFFFFF',
  cardCream: '#F6F1E6',
  shelfSurface: '#D9AE80',
  shelfFront: '#B68255',
  shelfShadow: '#8D603B',

  primary: '#2D5A3F',
  primaryDark: '#1F412D',
  primarySoft: '#E7F0EA',
  primaryMuted: '#6F8F79',

  sage: '#7FA88B',
  sageTint: '#E9F2EC',

  terracotta: '#C86D51',
  terracottaSoft: '#F8EAE4',

  amber: '#D48A29',
  amberSoft: '#FBF1DF',

  danger: '#B94538',
  dangerSoft: '#FCEBE8',

  text: '#1F2922',
  textSecondary: '#5D6960',
  textMuted: '#88948B',
  border: '#E9E4D8',
  borderStrong: '#D8D1C2',

  darkBg: '#122017',
  darkSurface: '#1B2E22',
  darkBorder: '#2D4837',
  white: '#FFFFFF',
  toastBg: '#1E2922',
} as const;

export const FONTS = {
  serif: 'PlayfairDisplay_600SemiBold',
  serifBold: 'PlayfairDisplay_700Bold',
  sans: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemi: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
} as const;

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#1F2922',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
    },
    android: { elevation: 3 },
    default: {
      shadowColor: '#1F2922',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#1F2922',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
    android: { elevation: 10 },
    default: {
      shadowColor: '#1F2922',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
  }),
} as const;

export const POT_COLORS = [
  { hex: '#C86D51', key: 'terracotta' },
  { hex: '#F1EDE4', key: 'ceramic' },
  { hex: '#7FA88B', key: 'sage' },
  { hex: '#D4A373', key: 'clay' },
  { hex: '#6A7A82', key: 'slate' },
  { hex: '#D9A5A0', key: 'rose' },
] as const;

export const ROOM_SPOTS = [
  'living_windowsill',
  'living_corner',
  'bedroom_nightstand',
  'bedroom_corner',
  'balcony',
  'office_desk',
  'bathroom_shelf',
] as const;
