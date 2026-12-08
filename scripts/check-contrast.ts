/**
 * WCAG AA Contrast Verification Script for M3 Tokens
 * Checks relative luminance and contrast ratios for all paired roles in Light and Dark modes.
 */

import { M3_LIGHT_COLORS, M3_DARK_COLORS } from '../src/styles/tokens/tokens';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return [r, g, b];
}

function getLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map(val => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrast(hex1: string, hex2: string): number {
  const l1 = getLuminance(hexToRgb(hex1));
  const l2 = getLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const PAIRINGS: Array<[string, string, number, string]> = [
  ['on-primary', 'primary', 4.5, 'Primary Button Text'],
  ['on-primary-container', 'primary-container', 4.5, 'Primary Container Badge'],
  ['on-secondary', 'secondary', 4.5, 'Secondary Button Text'],
  ['on-secondary-container', 'secondary-container', 4.5, 'Secondary Container Chip'],
  ['on-tertiary', 'tertiary', 4.5, 'Tertiary Action'],
  ['on-tertiary-container', 'tertiary-container', 4.5, 'Opportunity Chip / Label'],
  ['on-error', 'error', 4.5, 'Error Filled Button'],
  ['on-error-container', 'error-container', 4.5, 'Error Container Text'],
  ['on-surface', 'surface', 4.5, 'Main Body Text on Surface'],
  ['on-surface', 'surface-container-low', 4.5, 'Card Text on Low Container'],
  ['on-surface', 'surface-container', 4.5, 'Card Text on Default Container'],
  ['on-surface', 'surface-container-high', 4.5, 'Card Text on High Container'],
  ['on-surface', 'surface-container-highest', 4.5, 'Input Text on Highest Container'],
  ['on-surface-variant', 'surface', 4.5, 'Supporting Text on Surface'],
  ['on-surface-variant', 'surface-container-low', 4.5, 'Supporting Text on Low Container'],
  ['outline', 'surface', 3.0, 'Input & Card Outline'],
  ['inverse-on-surface', 'inverse-surface', 4.5, 'Snackbar Text'],
];

console.log('--- WCAG AA CONTRAST RATIO AUDIT ---');
let allPassed = true;

function auditScheme(name: string, scheme: Record<string, string>) {
  console.log(`\nScheme: ${name.toUpperCase()}`);
  for (const [fgKey, bgKey, minRatio, desc] of PAIRINGS) {
    const fg = scheme[fgKey];
    const bg = scheme[bgKey];
    if (!fg || !bg) {
      console.error(`Missing token: ${fgKey} or ${bgKey}`);
      allPassed = false;
      continue;
    }
    const ratio = getContrast(fg, bg);
    const passed = ratio >= minRatio;
    const formatted = ratio.toFixed(2);
    const status = passed ? 'PASS' : 'FAIL';
    console.log(`  [${status}] ${desc} (${fgKey} on ${bgKey}): ${formatted}:1 (min: ${minRatio}:1)`);
    if (!passed) allPassed = false;
  }
}

auditScheme('Light', M3_LIGHT_COLORS as any);
auditScheme('Dark', M3_DARK_COLORS as any);

if (!allPassed) {
  console.error('\nContrast checks FAILED!');
  process.exit(1);
} else {
  console.log('\nAll color pairings meet or exceed WCAG AA requirements!');
}
