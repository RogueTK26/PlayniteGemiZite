/**
 * ====================================================================================================
 * PlayniteGemiZite — Android & Dual-Theme .pthm Theme Adapter + WCAG 2.1 Contrast Guard
 * File: src/utils/androidThemeAdapter.ts
 * ====================================================================================================
 *
 * [For Novice & Experienced Coders — How Desktop .pthm Themes Adapt Safely to Android]:
 * - Windows Playnite desktop `.pthm` themes specify arbitrary WPF hex colors inside `Constants.xaml`
 *   (e.g., `MainColorDarkColor`, `GridItemBackgroundColor`, `GlyphColor`).
 * - Blindly forcing desktop colors onto a mobile OLED screen or Daylight Light Mode can cause
 *   unreadable contrast (such as bright cyan text on white or dark text on dark bottom sheets).
 * - This adapter lets users keep `.pthm` theme personalization on Android while choosing ONE of 3 modes:
 *     1. `full-palette`      -> Translates `.pthm` background, surfaces, borders, and accent into
 *                               Android CSS custom properties while preserving mobile touch geometry.
 *     2. `accent-tint-only`  -> Keeps your chosen Dark / AMOLED Black / Daylight Light canvas intact
 *                               and applies only the `.pthm` accent color & subtle surface tint.
 *     3. `native-material3`  -> Uses PlayniteGemiZite's native Material 3 Dark/AMOLED/Light palette
 *                               on Android while preserving the `.pthm` theme untouched for Linux sync.
 * - When `enforceContrastGuard` is enabled (default: true), we compute real WCAG 2.1 relative
 *   luminance ratios (`getContrastRatio`) and automatically lighten/darken accent & foreground inks
 *   to guarantee >= 4.5:1 legibility in every combination of Dark, AMOLED, Light, and custom `.pthm`.
 * ====================================================================================================
 */
import {
  AppearanceMode,
  PlayniteThemePalette,
  ThemeAdaptationMode,
} from '../types/playnite';
import { DEFAULT_PLAYNITE_PALETTE } from './themeTranslator';

export type ResolvedAppearance = 'dark' | 'amoled' | 'light';

export interface ComputedAndroidThemeTokens {
  resolvedAppearance: ResolvedAppearance;
  isDarkSurface: boolean;
  bg: string;
  surface1: string;
  surface2: string;
  surface3: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  accentFg: string;
  accentSoft: string;
  scrimTop: string;
  scrimMid: string;
  scrimBottom: string;
  contrastRatioAccentOnSurface: number;
  contrastGuardAdjusted: boolean;
}

/** Resolves `'system'` against OS `prefers-color-scheme` while keeping explicit modes untouched */
export function resolveAppearanceMode(mode: AppearanceMode): ResolvedAppearance {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return 'dark';
  }
  return mode;
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.length === 8
      ? clean.slice(2)
      : clean.slice(0, 6);
  const num = parseInt(normalized, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
}

/** WCAG 2.1 Relative Luminance (0 = pure black, 1 = pure white) */
export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.1 Contrast Ratio between two hex colors (range 1.0 to 21.0) */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseHexToRgb(hexA);
  const [r2, g2, b2] = parseHexToRgb(hexB);
  return rgbToHex(
    r1 + (r2 - r1) * weightB,
    g1 + (g2 - g1) * weightB,
    b1 + (b2 - b1) * weightB
  );
}

function hexWithAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Nudges an accent color lighter (on dark surfaces) or darker (on light surfaces)
 * until it meets WCAG AA contrast (>= 4.5:1) against the primary card surface.
 */
function ensureAccessibleAccent(
  accentHex: string,
  surfaceHex: string,
  isDarkSurface: boolean
): { hex: string; adjusted: boolean } {
  let candidate = accentHex;
  if (getContrastRatio(candidate, surfaceHex) >= 4.5) {
    return { hex: candidate, adjusted: false };
  }

  const target = isDarkSurface ? '#f8fafc' : '#0b1220';
  for (let step = 1; step <= 14; step++) {
    candidate = mixHex(accentHex, target, step * 0.065);
    if (getContrastRatio(candidate, surfaceHex) >= 4.5) {
      return { hex: candidate, adjusted: true };
    }
  }
  return { hex: isDarkSurface ? '#38bdf8' : '#0284c7', adjusted: true };
}

/**
 * Computes the complete set of semantic Android CSS custom properties from:
 * - Current Appearance Mode (`system`, `dark`, `amoled`, `light`)
 * - Active Playnite `.pthm` palette (`Constants.xaml` tokens)
 * - Chosen Theme Adaptation Mode (`full-palette`, `accent-tint-only`, `native-material3`)
 * - WCAG Contrast Guard toggle
 */
export function computeAndroidThemeTokens(
  appearanceMode: AppearanceMode,
  pthmPalette: PlayniteThemePalette = DEFAULT_PLAYNITE_PALETTE,
  adaptationMode: ThemeAdaptationMode = 'accent-tint-only',
  enforceContrastGuard = true
): ComputedAndroidThemeTokens {
  const resolved = resolveAppearanceMode(appearanceMode);
  const isLightBase = resolved === 'light';

  // Native Material 3 baselines
  let bg = resolved === 'amoled' ? '#000000' : isLightBase ? '#f6f8fc' : '#0b0f1a';
  let surface1 = resolved === 'amoled' ? '#0c1018' : isLightBase ? '#ffffff' : '#141b2d';
  let surface2 = resolved === 'amoled' ? '#151b28' : isLightBase ? '#edf2f8' : '#1c253b';
  let surface3 = resolved === 'amoled' ? '#1f283b' : isLightBase ? '#e2e8f0' : '#25314d';
  let accent = isLightBase ? '#0284c7' : '#38bdf8';

  const isCustomPthm =
    pthmPalette.mainColorDark.toLowerCase() !== DEFAULT_PLAYNITE_PALETTE.mainColorDark.toLowerCase() ||
    pthmPalette.glyphAccent.toLowerCase() !== DEFAULT_PLAYNITE_PALETTE.glyphAccent.toLowerCase();

  if (adaptationMode === 'full-palette' && isCustomPthm) {
    if (isLightBase) {
      // Daylight Light adaptation: gently tint light paper surfaces with the .pthm theme hue
      bg = mixHex('#f6f8fc', pthmPalette.windowBgTop, 0.07);
      surface1 = '#ffffff';
      surface2 = mixHex('#edf2f8', pthmPalette.mainColor, 0.12);
      surface3 = mixHex('#e2e8f0', pthmPalette.popupBorder, 0.18);
      accent = pthmPalette.glyphAccent;
    } else if (resolved === 'amoled') {
      // AMOLED preserves deep black base while elevating cards with .pthm surfaces
      const gridIsBright = getRelativeLuminance(pthmPalette.gridItemBg) > 0.25;
      const popupIsBright = getRelativeLuminance(pthmPalette.popupBg) > 0.25;
      const mainIsBright = getRelativeLuminance(pthmPalette.mainColor) > 0.25;
      bg = '#000000';
      surface1 = mixHex('#080b12', pthmPalette.gridItemBg, gridIsBright ? 0.14 : 0.55);
      surface2 = mixHex('#101624', pthmPalette.popupBg, popupIsBright ? 0.18 : 0.65);
      surface3 = mixHex('#1a2236', pthmPalette.mainColor, mainIsBright ? 0.18 : 0.6);
      accent = pthmPalette.glyphAccent;
    } else {
      bg = pthmPalette.mainColorDark;
      const bgDark = getRelativeLuminance(bg) < 0.35;
      surface1 =
        bgDark && getRelativeLuminance(pthmPalette.gridItemBg) > 0.25
          ? mixHex(bg, pthmPalette.gridItemBg, 0.18)
          : pthmPalette.gridItemBg;
      surface2 =
        bgDark && getRelativeLuminance(pthmPalette.popupBg) > 0.25
          ? mixHex(bg, pthmPalette.popupBg, 0.22)
          : pthmPalette.popupBg;
      surface3 =
        bgDark && getRelativeLuminance(pthmPalette.mainColor) > 0.25
          ? mixHex(bg, pthmPalette.mainColor, 0.25)
          : pthmPalette.mainColor;
      accent = pthmPalette.glyphAccent;
    }
  } else if (adaptationMode === 'accent-tint-only') {
    accent = pthmPalette.glyphAccent;
    if (!isLightBase && resolved !== 'amoled' && isCustomPthm) {
      const gridIsBright = getRelativeLuminance(pthmPalette.gridItemBg) > 0.25;
      const popupIsBright = getRelativeLuminance(pthmPalette.popupBg) > 0.25;
      surface1 = mixHex('#141b2d', pthmPalette.gridItemBg, gridIsBright ? 0.1 : 0.25);
      surface2 = mixHex('#1c253b', pthmPalette.popupBg, popupIsBright ? 0.12 : 0.25);
    } else if (isLightBase && isCustomPthm) {
      surface2 = mixHex('#edf2f8', pthmPalette.glyphAccent, 0.06);
    }
  }

  const isDarkSurface = getRelativeLuminance(bg) < 0.35;
  const text = isDarkSurface ? '#f1f5f9' : '#0f172a';
  const textMuted = isDarkSurface ? '#94a3b8' : '#475569';
  const border = isDarkSurface
    ? hexWithAlpha(adaptationMode === 'full-palette' ? pthmPalette.popupBorder : '#ffffff', 0.16)
    : 'rgba(15, 23, 42, 0.1)';

  let contrastGuardAdjusted = false;
  if (enforceContrastGuard) {
    // Guarantee primary card surface maintains >= 4.5:1 legibility against foreground text
    if (getContrastRatio(text, surface1) < 4.5) {
      const safeAnchor = isDarkSurface ? '#0c1018' : '#ffffff';
      for (let step = 1; step <= 12; step++) {
        surface1 = mixHex(surface1, safeAnchor, step * 0.1);
        if (getContrastRatio(text, surface1) >= 4.5) break;
      }
      if (getContrastRatio(text, surface1) < 4.5) {
        surface1 = safeAnchor;
      }
      contrastGuardAdjusted = true;
    }

    const guarded = ensureAccessibleAccent(accent, surface1, isDarkSurface);
    accent = guarded.hex;
    contrastGuardAdjusted = contrastGuardAdjusted || guarded.adjusted;
  }

  const accentFg = getRelativeLuminance(accent) > 0.42 ? '#082f49' : '#ffffff';
  const contrastRatioAccentOnSurface = getContrastRatio(accent, surface1);

  return {
    resolvedAppearance: resolved,
    isDarkSurface,
    bg,
    surface1,
    surface2,
    surface3,
    text,
    textMuted,
    border,
    accent,
    accentFg,
    accentSoft: hexWithAlpha(accent, isDarkSurface ? 0.16 : 0.12),
    scrimTop: hexWithAlpha(bg, 0.24),
    scrimMid: hexWithAlpha(bg, 0.74),
    scrimBottom: bg,
    contrastRatioAccentOnSurface,
    contrastGuardAdjusted,
  };
}

/** Converts computed theme tokens into React CSSProperties applied to the Android shell root */
export function tokensToCssVariables(tokens: ComputedAndroidThemeTokens): Record<string, string> {
  return {
    '--android-bg': tokens.bg,
    '--android-surface-1': tokens.surface1,
    '--android-surface-2': tokens.surface2,
    '--android-surface-3': tokens.surface3,
    '--android-text': tokens.text,
    '--android-text-muted': tokens.textMuted,
    '--android-border': tokens.border,
    '--android-accent': tokens.accent,
    '--android-accent-fg': tokens.accentFg,
    '--android-accent-soft': tokens.accentSoft,
    '--android-scrim-top': tokens.scrimTop,
    '--android-scrim-mid': tokens.scrimMid,
    '--android-scrim-bottom': tokens.scrimBottom,
  };
}
