// ---------------------------------------------------------------------------
// VitSensor design palette
// Professional, calm, clinical. Blue brand + slate neutrals + soft semantic
// tints used for badges/pills. Keys stay backward compatible with old screens.
// ---------------------------------------------------------------------------
export const colors = {
  // Brand
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryDeep: '#1E3A8A',
  primarySoft: '#EAF1FF',
  accent: '#0D9488', // teal accent for highlights / vitals
  accentSoft: '#D5F5F0',

  // Surfaces & structure
  background: '#F3F6FB',
  backgroundAlt: '#EEF2F9',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  surfaceMuted: '#F1F5F9',
  border: '#E5E9F0',
  borderStrong: '#D4DBE6',

  // Text
  text: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  textSubtle: '#94A3B8',
  onPrimary: '#FFFFFF',

  // Semantic
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0EA5E9',
  infoSoft: '#E0F2FE',

  // Misc
  overlay: 'rgba(15, 23, 42, 0.45)',
  shadow: '#0F172A',
};

// Status -> solid color and a soft tint (for pill backgrounds)
export const statusColors = {
  CRITICAL: '#DC2626',
  HIGH: '#EA580C',
  MODERATE: '#D97706',
  STABLE: '#16A34A',
  RECOVERING: '#0EA5E9',
  DISCHARGED: '#64748B',
  PENDING: '#D97706',
  ACKNOWLEDGED: '#0EA5E9',
  RESOLVED: '#16A34A',
  ESCALATED: '#DC2626',
};

export const statusSoftColors = {
  CRITICAL: '#FEE2E2',
  HIGH: '#FFEDD5',
  MODERATE: '#FEF3C7',
  STABLE: '#DCFCE7',
  RECOVERING: '#E0F2FE',
  DISCHARGED: '#F1F5F9',
  PENDING: '#FEF3C7',
  ACKNOWLEDGED: '#E0F2FE',
  RESOLVED: '#DCFCE7',
  ESCALATED: '#FEE2E2',
};

export type StatusKey = keyof typeof statusColors;
