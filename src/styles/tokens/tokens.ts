/**
 * Pre-compiled Material Design 3 tokens for PREBO
 * Prebo Design System V1.0.0 (Seed / Brand: #C4E875 on Pitch Black #080808)
 */

export const M3_LIGHT_COLORS = {
  "primary": "#C4E875",
  "on-primary": "#000000",
  "primary-container": "#1b260b",
  "on-primary-container": "#D2F865",
  "secondary": "#8A8A8A",
  "on-secondary": "#FFFFFF",
  "secondary-container": "#181818",
  "on-secondary-container": "#EDEDED",
  "tertiary": "#D2F865",
  "on-tertiary": "#000000",
  "tertiary-container": "#202b0c",
  "on-tertiary-container": "#C4E875",
  "error": "#ff6b6b",
  "on-error": "#000000",
  "error-container": "#330f0f",
  "on-error-container": "#ffdad6",
  "surface": "#080808",
  "surface-dim": "#050505",
  "surface-bright": "#1c1c1c",
  "surface-container-lowest": "#000000",
  "surface-container-low": "#111111",
  "surface-container": "#141414",
  "surface-container-high": "#161616",
  "surface-container-highest": "#202020",
  "on-surface": "#EDEDED",
  "on-surface-variant": "#8A8A8A",
  "outline": "#2A2A2A",
  "outline-variant": "#242424",
  "inverse-surface": "#EDEDED",
  "inverse-on-surface": "#080808",
  "inverse-primary": "#C4E875",
  "scrim": "#000000"
} as const;

export const M3_DARK_COLORS = {
  "primary": "#C4E875",
  "on-primary": "#000000",
  "primary-container": "#1b260b",
  "on-primary-container": "#D2F865",
  "secondary": "#8A8A8A",
  "on-secondary": "#FFFFFF",
  "secondary-container": "#181818",
  "on-secondary-container": "#EDEDED",
  "tertiary": "#D2F865",
  "on-tertiary": "#000000",
  "tertiary-container": "#202b0c",
  "on-tertiary-container": "#C4E875",
  "error": "#ff6b6b",
  "on-error": "#000000",
  "error-container": "#330f0f",
  "on-error-container": "#ffdad6",
  "surface": "#080808",
  "surface-dim": "#050505",
  "surface-bright": "#1c1c1c",
  "surface-container-lowest": "#000000",
  "surface-container-low": "#111111",
  "surface-container": "#141414",
  "surface-container-high": "#161616",
  "surface-container-highest": "#202020",
  "on-surface": "#EDEDED",
  "on-surface-variant": "#8A8A8A",
  "outline": "#2A2A2A",
  "outline-variant": "#242424",
  "inverse-surface": "#EDEDED",
  "inverse-on-surface": "#080808",
  "inverse-primary": "#C4E875",
  "scrim": "#000000"
} as const;

export const M3_SEMANTIC_MAPPINGS = {
  importance: {
    critical: { range: [9, 10], role: 'primary', onRole: 'on-primary', variant: 'filled' },
    high: { range: [7, 8], role: 'primary-container', onRole: 'on-primary-container', variant: 'tonal' },
    medium: { range: [4, 6], role: 'surface-container-high', onRole: 'on-surface', variant: 'surface' },
    low: { range: [1, 3], role: 'surface-container-low', onRole: 'on-surface-variant', variant: 'outlined' },
  },
  opportunity: { role: 'tertiary-container', onRole: 'on-tertiary-container' },
  status: {
    sent: { role: 'secondary-container', onRole: 'on-secondary-container', icon: 'check' },
    pending: { role: 'surface-container-highest', onRole: 'on-surface-variant', icon: 'schedule' },
    failed: { role: 'error-container', onRole: 'on-error-container', icon: 'error' },
  },
  link: { role: 'primary' },
} as const;

export const M3_BREAKPOINTS = {
  compact: 600,
  medium: 840,
  expanded: 1200,
  large: 1600,
} as const;
