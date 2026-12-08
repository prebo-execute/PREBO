/**
 * Build-time M3 Token Generator using @material/material-color-utilities
 * Seed: #1F5F7A (Deep Blue-Teal)
 * Tertiary: Warm, desaturated amber/ochre (Hue 65, Chroma 32) exclusively for opportunities
 */

import fs from 'fs';
import path from 'path';
import {
  TonalPalette,
  Hct,
  hexFromArgb,
  argbFromHex,
} from '@material/material-color-utilities';

const SEED_HEX = '#1F5F7A';
const seedHct = Hct.fromInt(argbFromHex(SEED_HEX));

// Palettes
const primaryPalette = TonalPalette.fromHueAndChroma(seedHct.hue, seedHct.chroma);
const secondaryPalette = TonalPalette.fromHueAndChroma(seedHct.hue, 16);
const tertiaryPalette = TonalPalette.fromHueAndChroma(65, 32); // Desaturated amber/ochre
const neutralPalette = TonalPalette.fromHueAndChroma(seedHct.hue, 6);
const neutralVariantPalette = TonalPalette.fromHueAndChroma(seedHct.hue, 8);
const errorPalette = TonalPalette.fromHueAndChroma(25, 84);

function hex(palette: TonalPalette, tone: number): string {
  return hexFromArgb(palette.tone(tone));
}

// Light Scheme
const lightColors = {
  primary: hex(primaryPalette, 40),
  'on-primary': hex(primaryPalette, 100),
  'primary-container': hex(primaryPalette, 90),
  'on-primary-container': hex(primaryPalette, 10),
  secondary: hex(secondaryPalette, 40),
  'on-secondary': hex(secondaryPalette, 100),
  'secondary-container': hex(secondaryPalette, 90),
  'on-secondary-container': hex(secondaryPalette, 10),
  tertiary: hex(tertiaryPalette, 40),
  'on-tertiary': hex(tertiaryPalette, 100),
  'tertiary-container': hex(tertiaryPalette, 90),
  'on-tertiary-container': hex(tertiaryPalette, 10),
  error: hex(errorPalette, 40),
  'on-error': hex(errorPalette, 100),
  'error-container': hex(errorPalette, 90),
  'on-error-container': hex(errorPalette, 10),
  surface: hex(neutralPalette, 98),
  'surface-dim': hex(neutralPalette, 87),
  'surface-bright': hex(neutralPalette, 98),
  'surface-container-lowest': hex(neutralPalette, 100),
  'surface-container-low': hex(neutralPalette, 96),
  'surface-container': hex(neutralPalette, 94),
  'surface-container-high': hex(neutralPalette, 92),
  'surface-container-highest': hex(neutralPalette, 90),
  'on-surface': hex(neutralPalette, 10),
  'on-surface-variant': hex(neutralVariantPalette, 30),
  outline: hex(neutralVariantPalette, 50),
  'outline-variant': hex(neutralVariantPalette, 80),
  'inverse-surface': hex(neutralPalette, 20),
  'inverse-on-surface': hex(neutralPalette, 95),
  'inverse-primary': hex(primaryPalette, 80),
  scrim: '#000000',
};

// Dark Scheme
const darkColors = {
  primary: hex(primaryPalette, 80),
  'on-primary': hex(primaryPalette, 20),
  'primary-container': hex(primaryPalette, 30),
  'on-primary-container': hex(primaryPalette, 90),
  secondary: hex(secondaryPalette, 80),
  'on-secondary': hex(secondaryPalette, 20),
  'secondary-container': hex(secondaryPalette, 30),
  'on-secondary-container': hex(secondaryPalette, 90),
  tertiary: hex(tertiaryPalette, 80),
  'on-tertiary': hex(tertiaryPalette, 20),
  'tertiary-container': hex(tertiaryPalette, 30),
  'on-tertiary-container': hex(tertiaryPalette, 90),
  error: hex(errorPalette, 80),
  'on-error': hex(errorPalette, 20),
  'error-container': hex(errorPalette, 30),
  'on-error-container': hex(errorPalette, 90),
  surface: hex(neutralPalette, 6),
  'surface-dim': hex(neutralPalette, 6),
  'surface-bright': hex(neutralPalette, 24),
  'surface-container-lowest': hex(neutralPalette, 4),
  'surface-container-low': hex(neutralPalette, 10),
  'surface-container': hex(neutralPalette, 12),
  'surface-container-high': hex(neutralPalette, 17),
  'surface-container-highest': hex(neutralPalette, 22),
  'on-surface': hex(neutralPalette, 90),
  'on-surface-variant': hex(neutralVariantPalette, 80),
  outline: hex(neutralVariantPalette, 60),
  'outline-variant': hex(neutralVariantPalette, 30),
  'inverse-surface': hex(neutralPalette, 90),
  'inverse-on-surface': hex(neutralPalette, 20),
  'inverse-primary': hex(primaryPalette, 40),
  scrim: '#000000',
};

// Ensure directories
const tokensDir = path.resolve(process.cwd(), 'src/styles/tokens');
fs.mkdirSync(tokensDir, { recursive: true });

// 1. Output colors.css
let colorsCss = `/* Material Design 3 Dynamic Color Tokens (Build-Time Generated from Seed ${SEED_HEX}) */\n:root {\n`;
for (const [key, val] of Object.entries(lightColors)) {
  colorsCss += `  --md-sys-color-${key}: ${val};\n`;
}
colorsCss += `  /* State Layer Opacities */\n`;
colorsCss += `  --md-sys-state-hover-opacity: 0.08;\n`;
colorsCss += `  --md-sys-state-focus-opacity: 0.10;\n`;
colorsCss += `  --md-sys-state-pressed-opacity: 0.10;\n`;
colorsCss += `  --md-sys-state-dragged-opacity: 0.16;\n`;
colorsCss += `}\n\n`;

colorsCss += `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n`;
for (const [key, val] of Object.entries(darkColors)) {
  colorsCss += `    --md-sys-color-${key}: ${val};\n`;
}
colorsCss += `  }\n}\n\n`;

colorsCss += `:root[data-theme="dark"] {\n`;
for (const [key, val] of Object.entries(darkColors)) {
  colorsCss += `  --md-sys-color-${key}: ${val};\n`;
}
colorsCss += `}\n`;

fs.writeFileSync(path.join(tokensDir, 'colors.css'), colorsCss);

// 2. Output typography.css
const typographyCss = `/* Material Design 3 Typography Tokens (Roboto Flex) */
:root {
  --md-sys-typescale-display-large-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-display-large-size: 3.5625rem; /* 57px */
  --md-sys-typescale-display-large-line-height: 4rem; /* 64px */
  --md-sys-typescale-display-large-weight: 400;
  --md-sys-typescale-display-large-tracking: -0.25px;

  --md-sys-typescale-display-medium-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-display-medium-size: 2.8125rem; /* 45px */
  --md-sys-typescale-display-medium-line-height: 3.25rem; /* 52px */
  --md-sys-typescale-display-medium-weight: 400;
  --md-sys-typescale-display-medium-tracking: 0px;

  --md-sys-typescale-display-small-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-display-small-size: 2.25rem; /* 36px */
  --md-sys-typescale-display-small-line-height: 2.75rem; /* 44px */
  --md-sys-typescale-display-small-weight: 400;
  --md-sys-typescale-display-small-tracking: 0px;

  --md-sys-typescale-headline-large-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-headline-large-size: 2rem; /* 32px */
  --md-sys-typescale-headline-large-line-height: 2.5rem; /* 40px */
  --md-sys-typescale-headline-large-weight: 400;
  --md-sys-typescale-headline-large-tracking: 0px;

  --md-sys-typescale-headline-medium-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-headline-medium-size: 1.75rem; /* 28px */
  --md-sys-typescale-headline-medium-line-height: 2.25rem; /* 36px */
  --md-sys-typescale-headline-medium-weight: 400;
  --md-sys-typescale-headline-medium-tracking: 0px;

  --md-sys-typescale-headline-small-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-headline-small-size: 1.5rem; /* 24px */
  --md-sys-typescale-headline-small-line-height: 2rem; /* 32px */
  --md-sys-typescale-headline-small-weight: 400;
  --md-sys-typescale-headline-small-tracking: 0px;

  --md-sys-typescale-title-large-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-title-large-size: 1.375rem; /* 22px */
  --md-sys-typescale-title-large-line-height: 1.75rem; /* 28px */
  --md-sys-typescale-title-large-weight: 500;
  --md-sys-typescale-title-large-tracking: 0px;

  --md-sys-typescale-title-medium-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-title-medium-size: 1rem; /* 16px */
  --md-sys-typescale-title-medium-line-height: 1.5rem; /* 24px */
  --md-sys-typescale-title-medium-weight: 500;
  --md-sys-typescale-title-medium-tracking: 0.15px;

  --md-sys-typescale-title-small-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-title-small-size: 0.875rem; /* 14px */
  --md-sys-typescale-title-small-line-height: 1.25rem; /* 20px */
  --md-sys-typescale-title-small-weight: 500;
  --md-sys-typescale-title-small-tracking: 0.1px;

  --md-sys-typescale-body-large-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-body-large-size: 1rem; /* 16px */
  --md-sys-typescale-body-large-line-height: 1.5rem; /* 24px */
  --md-sys-typescale-body-large-weight: 400;
  --md-sys-typescale-body-large-tracking: 0.5px;

  --md-sys-typescale-body-medium-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-body-medium-size: 0.875rem; /* 14px */
  --md-sys-typescale-body-medium-line-height: 1.25rem; /* 20px */
  --md-sys-typescale-body-medium-weight: 400;
  --md-sys-typescale-body-medium-tracking: 0.25px;

  --md-sys-typescale-body-small-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-body-small-size: 0.75rem; /* 12px */
  --md-sys-typescale-body-small-line-height: 1rem; /* 16px */
  --md-sys-typescale-body-small-weight: 400;
  --md-sys-typescale-body-small-tracking: 0.4px;

  --md-sys-typescale-label-large-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-label-large-size: 0.875rem; /* 14px */
  --md-sys-typescale-label-large-line-height: 1.25rem; /* 20px */
  --md-sys-typescale-label-large-weight: 500;
  --md-sys-typescale-label-large-tracking: 0.1px;

  --md-sys-typescale-label-medium-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-label-medium-size: 0.75rem; /* 12px */
  --md-sys-typescale-label-medium-line-height: 1rem; /* 16px */
  --md-sys-typescale-label-medium-weight: 500;
  --md-sys-typescale-label-medium-tracking: 0.5px;

  --md-sys-typescale-label-small-font: 'Roboto Flex', Roboto, system-ui, sans-serif;
  --md-sys-typescale-label-small-size: 0.6875rem; /* 11px */
  --md-sys-typescale-label-small-line-height: 1rem; /* 16px */
  --md-sys-typescale-label-small-weight: 500;
  --md-sys-typescale-label-small-tracking: 0.5px;
}
`;
fs.writeFileSync(path.join(tokensDir, 'typography.css'), typographyCss);

// 3. Output shape.css
const shapeCss = `/* Material Design 3 Shape Tokens */
:root {
  --md-sys-shape-corner-extra-small: 4px;
  --md-sys-shape-corner-small: 8px;
  --md-sys-shape-corner-medium: 12px;
  --md-sys-shape-corner-large: 16px;
  --md-sys-shape-corner-extra-large: 28px;
  --md-sys-shape-corner-full: 9999px;
}
`;
fs.writeFileSync(path.join(tokensDir, 'shape.css'), shapeCss);

// 4. Output elevation.css
const elevationCss = `/* Material Design 3 Elevation & Shadow Tokens */
:root {
  --md-sys-elevation-level0: none;
  --md-sys-elevation-level1: 0px 1px 3px 1px rgba(0, 0, 0, 0.15), 0px 1px 2px 0px rgba(0, 0, 0, 0.30);
  --md-sys-elevation-level2: 0px 2px 6px 2px rgba(0, 0, 0, 0.15), 0px 1px 2px 0px rgba(0, 0, 0, 0.30);
  --md-sys-elevation-level3: 0px 4px 8px 3px rgba(0, 0, 0, 0.15), 0px 1px 3px 0px rgba(0, 0, 0, 0.30);
  --md-sys-elevation-level4: 0px 6px 10px 4px rgba(0, 0, 0, 0.15), 0px 2px 3px 0px rgba(0, 0, 0, 0.30);
  --md-sys-elevation-level5: 0px 8px 12px 6px rgba(0, 0, 0, 0.15), 0px 4px 4px 0px rgba(0, 0, 0, 0.30);
}
`;
fs.writeFileSync(path.join(tokensDir, 'elevation.css'), elevationCss);

// 5. Output motion.css
const motionCss = `/* Material Design 3 Motion Tokens */
:root {
  --md-sys-motion-easing-emphasized: cubic-bezier(0.2, 0, 0, 1);
  --md-sys-motion-easing-emphasized-decelerate: cubic-bezier(0.05, 0.7, 0.1, 1);
  --md-sys-motion-easing-emphasized-accelerate: cubic-bezier(0.3, 0, 0.8, 0.15);
  --md-sys-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
  --md-sys-motion-easing-standard-decelerate: cubic-bezier(0, 0, 0.2, 1);
  --md-sys-motion-easing-standard-accelerate: cubic-bezier(0.4, 0, 1, 1);

  --md-sys-motion-duration-short1: 50ms;
  --md-sys-motion-duration-short2: 100ms;
  --md-sys-motion-duration-short3: 150ms;
  --md-sys-motion-duration-short4: 200ms;
  --md-sys-motion-duration-medium1: 250ms;
  --md-sys-motion-duration-medium2: 300ms;
  --md-sys-motion-duration-medium3: 350ms;
  --md-sys-motion-duration-medium4: 400ms;
  --md-sys-motion-duration-long1: 450ms;
  --md-sys-motion-duration-long2: 500ms;
}
`;
fs.writeFileSync(path.join(tokensDir, 'motion.css'), motionCss);

// 6. Output index.css aggregating tokens
const indexCss = `@import './colors.css';
@import './typography.css';
@import './shape.css';
@import './elevation.css';
@import './motion.css';

/* Focus Ring Specification (Section 6) */
:focus-visible {
  outline: 3px solid var(--md-sys-color-primary);
  outline-offset: 2px;
}

/* Reduced Motion Override */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
`;
fs.writeFileSync(path.join(tokensDir, 'index.css'), indexCss);

// 7. Output tokens.ts for code & test inspection
const tokensTs = `/**
 * Pre-compiled Material Design 3 tokens for PREBO
 * Seed: ${SEED_HEX}
 */

export const M3_LIGHT_COLORS = ${JSON.stringify(lightColors, null, 2)} as const;
export const M3_DARK_COLORS = ${JSON.stringify(darkColors, null, 2)} as const;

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
`;
fs.writeFileSync(path.join(tokensDir, 'tokens.ts'), tokensTs);

// 8. Replace /app/design_guidelines.json with M3 Token Spec
const designGuidelines = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "name": "PREBO Material Design 3 Design System Specification",
  "version": "3.0.0",
  "seedColor": SEED_HEX,
  "description": "Comprehensive M3 token specification and component conversion rules for PREBO.",
  "tokens": {
    "colors": {
      "light": lightColors,
      "dark": darkColors
    },
    "typography": {
      "family": "Roboto Flex, Roboto, system-ui, sans-serif",
      "scale": {
        "displayLarge": { "size": "57px", "lineHeight": "64px", "weight": 400, "tracking": "-0.25px" },
        "displayMedium": { "size": "45px", "lineHeight": "52px", "weight": 400, "tracking": "0px" },
        "displaySmall": { "size": "36px", "lineHeight": "44px", "weight": 400, "tracking": "0px" },
        "headlineLarge": { "size": "32px", "lineHeight": "40px", "weight": 400, "tracking": "0px" },
        "headlineMedium": { "size": "28px", "lineHeight": "36px", "weight": 400, "tracking": "0px" },
        "headlineSmall": { "size": "24px", "lineHeight": "32px", "weight": 400, "tracking": "0px" },
        "titleLarge": { "size": "22px", "lineHeight": "28px", "weight": 500, "tracking": "0px" },
        "titleMedium": { "size": "16px", "lineHeight": "24px", "weight": 500, "tracking": "0.15px" },
        "titleSmall": { "size": "14px", "lineHeight": "20px", "weight": 500, "tracking": "0.1px" },
        "bodyLarge": { "size": "16px", "lineHeight": "24px", "weight": 400, "tracking": "0.5px" },
        "bodyMedium": { "size": "14px", "lineHeight": "20px", "weight": 400, "tracking": "0.25px" },
        "bodySmall": { "size": "12px", "lineHeight": "16px", "weight": 400, "tracking": "0.4px" },
        "labelLarge": { "size": "14px", "lineHeight": "20px", "weight": 500, "tracking": "0.1px" },
        "labelMedium": { "size": "12px", "lineHeight": "16px", "weight": 500, "tracking": "0.5px" },
        "labelSmall": { "size": "11px", "lineHeight": "16px", "weight": 500, "tracking": "0.5px" }
      }
    },
    "shape": {
      "extraSmall": "4px",
      "small": "8px",
      "medium": "12px",
      "large": "16px",
      "extraLarge": "28px",
      "full": "9999px"
    },
    "elevation": {
      "tonalSurfaces": [
        "surface-container-lowest",
        "surface-container-low",
        "surface-container",
        "surface-container-high",
        "surface-container-highest"
      ],
      "shadowLevels": [0, 1, 2, 3, 4, 5]
    },
    "stateLayers": {
      "hover": "8%",
      "focus": "10%",
      "pressed": "10%",
      "dragged": "16%",
      "disabledContent": "38%",
      "disabledContainer": "12%"
    },
    "motion": {
      "easings": {
        "emphasized": "cubic-bezier(0.2, 0, 0, 1)",
        "emphasizedDecelerate": "cubic-bezier(0.05, 0.7, 0.1, 1)",
        "emphasizedAccelerate": "cubic-bezier(0.3, 0, 0.8, 0.15)",
        "standard": "cubic-bezier(0.2, 0, 0, 1)"
      },
      "durations": {
        "short": "100-200ms",
        "medium": "250-350ms",
        "long": "400-500ms"
      }
    },
    "breakpoints": {
      "compact": "< 600px",
      "medium": "600px - 839px",
      "expanded": "840px - 1199px",
      "large": "1200px - 1599px",
      "extraLarge": "1600px+"
    }
  },
  "semanticMapping": {
    "importance9to10": "Filled primary label (on-primary)",
    "importance7to8": "primary-container label (on-primary-container)",
    "importance4to6": "surface-container-high label (on-surface)",
    "importance1to3": "outlined label (outline-variant, on-surface-variant)",
    "opportunity": "tertiary-container (on-tertiary-container)",
    "sentSuccess": "secondary-container with check icon",
    "pendingRetry": "surface-container-highest with schedule icon",
    "failedSkipped": "error-container with error icon",
    "externalLink": "primary text, underline on hover and focus"
  },
  "rules": {
    "noPurpleGradients": true,
    "noEmoji": true,
    "singleIconFamily": "Material Symbols Outlined",
    "noShadowsOnCards": "Tonal elevation first",
    "opaqueOverlays": true,
    "minTouchTarget": "48x48dp"
  }
};

fs.writeFileSync(path.resolve(process.cwd(), 'design_guidelines.json'), JSON.stringify(designGuidelines, null, 2));

console.log("M3 TOKENS GENERATION COMPLETE!");
console.log("Light Primary:", lightColors.primary);
console.log("Dark Primary:", darkColors.primary);
console.log("Light Tertiary Container:", lightColors['tertiary-container']);
console.log("Light Surface:", lightColors.surface);
