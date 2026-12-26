import type { EventStatus } from '@/domain/status';

export const colors = {
  primary: '#0F2344',
  primaryPressed: '#1B3766',
  onPrimary: '#FFFFFF',
  accent: '#2563EB',
  accentSoft: '#E8EFFD',
  background: '#F5F7FA',
  surface: '#FFFFFF',
  border: '#D5DCE8',
  /** Darker than `border`, because the edge of a field is the only sign that something can be entered there. */
  fieldBorder: '#7C8AA5',
  text: '#0F2344',
  textMuted: '#55637C',
  danger: '#B42318',
  dangerPressed: '#912018',
  onDanger: '#FFFFFF',
  scrim: 'rgba(15, 35, 68, 0.5)',
} as const;

/** Badge colours. Every text/background pair meets WCAG AA (see tokens.test.ts). */
export const statusColors: Record<EventStatus, { text: string; background: string; dot: string }> = {
  pending_confirmation: { text: '#92400E', background: '#FEF3C7', dot: '#D97706' },
  confirmed: { text: '#166534', background: '#DCFCE7', dot: '#16A34A' },
  cancelled: { text: '#991B1B', background: '#FEE2E2', dot: '#DC2626' },
};

export type NoticeTone = 'info' | 'success' | 'warning' | 'error';

export const noticeColors: Record<NoticeTone, { text: string; background: string; icon: string }> = {
  info: { text: colors.text, background: colors.accentSoft, icon: colors.accent },
  success: { text: '#166534', background: '#DCFCE7', icon: '#166534' },
  warning: { text: '#92400E', background: '#FEF3C7', icon: '#92400E' },
  error: { text: '#991B1B', background: '#FEE2E2', icon: '#991B1B' },
};

/** 4-point spacing scale, in dp. */
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 20, pill: 999 } as const;

/** Smallest touch target Android recommends, in dp. */
export const minTouchTarget = 48;

/** Keeps lines readable on tablets and foldables. */
export const maxContentWidth = 640;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 32 },
  heading: { fontFamily: fonts.semiBold, fontSize: 18, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  emphasis: { fontFamily: fonts.semiBold, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
} as const;

export type TextVariant = keyof typeof typography;
