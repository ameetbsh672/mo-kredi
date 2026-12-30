import { useColorScheme } from 'react-native';

const light = {
  bg: '#F7F3F6',
  card: '#FFFFFF',
  ink: '#2A1726',
  muted: '#6A5566',
  line: '#DFD2DB',
  accent: '#6B2A5B',
  onAccent: '#FFFFFF',
  accentSoft: '#F0DDEA',
  warn: '#A3341F',
  warnSoft: '#FAE4DE',
  ok: '#23693F',
};
const dark: typeof light = {
  bg: '#170F15',
  card: '#241922',
  ink: '#F4EAF1',
  muted: '#BCA6B6',
  line: '#46343F',
  accent: '#EBA9D6',
  onAccent: '#3B1131',
  accentSoft: '#4A2A40',
  warn: '#FF9C85',
  warnSoft: '#40211B',
  ok: '#7CCB98',
};

export type Theme = typeof light;
export const useDark = () => useColorScheme() === 'dark';
export const useTheme = (): Theme => (useDark() ? dark : light);
