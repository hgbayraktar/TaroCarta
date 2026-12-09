export const colors = {
  background: '#110D24',
  surface: '#1A1433',
  surfaceAlt: '#251940',
  gold: '#C9A84C',
  goldLight: '#E8C96A',
  purple: '#8B5CF6',
  purpleLight: '#B9A0E8',
  text: '#F0E6D3',
  textMuted: '#8B8FA8',
  border: '#3A2E5C',
} as const;

export type ColorKey = keyof typeof colors;
