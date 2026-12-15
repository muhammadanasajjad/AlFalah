import colours from './colours.json';

export type Colours = typeof colours;

export const theme = {
  colours,
  spacing: (n: number) => n * 4,
  radius: {
    sm: 6,
    md: 10,
    lg: 16,
  },
  font: {
    arabic: {
      madani: 'KFGQPC HAFS Uthmanic Script',
      indopak: 'AlQuran IndoPak by QuranWBW',
    },
    qcfSurahNames: 'sura_names',
    body: 'System',
  },
} as const;

export type Theme = typeof theme;
export default theme;
