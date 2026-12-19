/** Design tokens: claude-docs/plan-v1.md §9. Light theme first. */

export const colors = {
  bg: '#FAF8F5',
  surface: '#FFFFFF',
  text: '#1F2328',
  textMuted: '#5F6670',
  border: '#E7E3DC',
  primary: '#0F6E66',
  primaryPressed: '#0B5751',
  primarySoft: '#E3F1EF',
  onPrimary: '#FFFFFF',
  success: '#1E7B45',
  successSoft: '#E5F3EA',
  warning: '#A35A00',
  warningSoft: '#FBF0DE',
  danger: '#B42318',
  dangerSoft: '#FBE9E7',
  neutral: '#6B7280',
  neutralSoft: '#EFEDE9',
  disabled: '#C9C5BE',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const fonts = {
  regular: 'NotoSans_400Regular',
  medium: 'NotoSans_500Medium',
  semibold: 'NotoSans_600SemiBold',
} as const;

export const type = {
  caption: { fontSize: 12, lineHeight: 16, fontFamily: fonts.regular },
  label: { fontSize: 14, lineHeight: 20, fontFamily: fonts.medium },
  body: { fontSize: 16, lineHeight: 24, fontFamily: fonts.regular },
  subtitle: { fontSize: 18, lineHeight: 26, fontFamily: fonts.semibold },
  title: { fontSize: 22, lineHeight: 30, fontFamily: fonts.semibold },
  heading: { fontSize: 28, lineHeight: 36, fontFamily: fonts.semibold },
  money: { fontSize: 36, lineHeight: 44, fontFamily: fonts.semibold },
} as const;

export type TypeVariant = keyof typeof type;

export const sizes = {
  buttonHeight: 52,
  inputHeight: 52,
  minTouch: 48,
  screenPadding: 16,
  icon: 22,
  iconStroke: 1.75,
} as const;

export type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

export const tones: Record<Tone, { fg: string; bg: string }> = {
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  neutral: { fg: colors.neutral, bg: colors.neutralSoft },
  primary: { fg: colors.primary, bg: colors.primarySoft },
};
