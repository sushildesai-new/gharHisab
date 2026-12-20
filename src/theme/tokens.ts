/**
 * Design tokens: "warm & crafted" (P5a). Warm paper, deep indigo, marigold and terracotta,
 * Baloo 2 for display text and money, Noto Sans for reading.
 *
 * Contrast (WCAG): every text colour below passes 4.5:1 on `bg`, `surface` and its own `*Soft`
 * background. Marigold is a fill/highlight colour only; text on it uses `onMarigold`.
 */

export const palette = {
  paper: '#FBF6EE',
  paperDeep: '#F4ECDF',
  card: '#FFFDF9',
  ink: '#1E1B2E',
  inkMuted: '#5E5A6E',
  line: '#ECE3D5',
  indigo: '#2E2A6E',
  indigoPressed: '#221F56',
  indigoSoft: '#E9E7F6',
  indigoGlow: '#4A44A0',
  marigold: '#F2A93B',
  marigoldSoft: '#FCEBD0',
  marigoldDeep: '#8A5300',
  /** Fill only (3.9:1 as text); accent text uses tones.accent.fg. */
  terracotta: '#C8553D',
  terracottaSoft: '#F8E3DD',
  leaf: '#276B43',
  leafSoft: '#E4F1E8',
} as const;

export const colors = {
  bg: palette.paper,
  bgDeep: palette.paperDeep,
  surface: palette.card,
  text: palette.ink,
  textMuted: palette.inkMuted,
  border: palette.line,
  primary: palette.indigo,
  primaryPressed: palette.indigoPressed,
  primarySoft: palette.indigoSoft,
  onPrimary: '#FFFFFF',
  /** Text on the indigo hero card. */
  onHero: '#FFFFFF',
  onHeroMuted: '#C9C6EC',
  highlight: palette.marigold,
  highlightSoft: palette.marigoldSoft,
  onMarigold: palette.ink,
  accent: palette.terracotta,
  accentSoft: palette.terracottaSoft,
  success: palette.leaf,
  successSoft: palette.leafSoft,
  warning: palette.marigoldDeep,
  warningSoft: palette.marigoldSoft,
  danger: '#B42318',
  dangerSoft: '#FBE7E4',
  neutral: '#6A6577',
  neutralSoft: '#EFEAE2',
  disabled: '#CFC8BC',
  shadow: '#3B2A14',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

export const fonts = {
  regular: 'NotoSans_400Regular',
  medium: 'NotoSans_500Medium',
  semibold: 'NotoSans_600SemiBold',
  display: 'Baloo2_600SemiBold',
  displayBold: 'Baloo2_700Bold',
} as const;

export const type = {
  caption: { fontSize: 12, lineHeight: 16, fontFamily: fonts.regular },
  label: { fontSize: 14, lineHeight: 20, fontFamily: fonts.medium },
  body: { fontSize: 16, lineHeight: 24, fontFamily: fonts.regular },
  subtitle: { fontSize: 19, lineHeight: 26, fontFamily: fonts.display },
  title: { fontSize: 24, lineHeight: 30, fontFamily: fonts.display },
  heading: { fontSize: 32, lineHeight: 38, fontFamily: fonts.displayBold },
  display: { fontSize: 40, lineHeight: 46, fontFamily: fonts.displayBold },
  money: { fontSize: 38, lineHeight: 46, fontFamily: fonts.displayBold },
} as const;

export type TypeVariant = keyof typeof type;

export const sizes = {
  buttonHeight: 54,
  inputHeight: 54,
  minTouch: 48,
  screenPadding: 20,
  icon: 22,
  iconStroke: 1.75,
} as const;

/** Soft, warm shadow for cards. Android uses elevation, which only takes a number. */
export const shadow = {
  card: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  lifted: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
} as const;

/** Motion timings (ms) and springs. Short and soft; skipped when the user turns on Reduce Motion. */
export const motion = {
  fast: 160,
  base: 260,
  slow: 420,
  stagger: 55,
  spring: { damping: 16, stiffness: 220, mass: 0.8 },
  bouncy: { damping: 10, stiffness: 180, mass: 0.7 },
} as const;

export type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'primary' | 'accent';

export const tones: Record<Tone, { fg: string; bg: string }> = {
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  neutral: { fg: colors.neutral, bg: colors.neutralSoft },
  primary: { fg: colors.primary, bg: colors.primarySoft },
  accent: { fg: '#9A3B27', bg: colors.accentSoft },
};

/** Warm avatar colours, picked by name so a person always gets the same one. */
export const avatarTones = [
  { bg: palette.marigoldSoft, fg: palette.marigoldDeep },
  { bg: palette.indigoSoft, fg: palette.indigo },
  { bg: palette.terracottaSoft, fg: '#9A3B27' },
  { bg: palette.leafSoft, fg: palette.leaf },
] as const;
