// MIRROWL brand tokens. Mirrors BRAND_BIBLE.md; change both together, with owner approval.
import logo from '../../public/brand/logo.json';

export const C = {
  black: '#050505',
  charcoal: '#151515',
  goldAntique: '#C6A15B',
  goldWarm: '#D4AF6A',
  ivory: '#E8E3D8',
  bronze: '#60451F', // never for text (2.3:1)
  // logo-only references (measured from the banner)
  logoGold: '#E5A73F',
  logoSilver: '#E2E0DD',
} as const;

export const FONT = {
  serif: 'Cormorant Garamond',
  sans: 'Montserrat',
} as const;

export const FPS = 30;

export type Format = 'short' | 'long';

export const FRAME: Record<Format, { w: number; h: number }> = {
  short: { w: 1080, h: 1920 },
  long: { w: 1920, h: 1080 },
};

/** Text-safe rectangles (x0, y0, x1, y1). Short-form: conservative union of Shorts / Reels / TikTok UI. */
export const SAFE: Record<Format, { x0: number; y0: number; x1: number; y1: number }> = {
  short: { x0: 60, y0: 220, x1: 940, y1: 1440 },
  long: { x0: 96, y0: 54, x1: 1824, y1: 1026 },
};

/** Typography scale per format (px). */
export const TYPE: Record<
  Format,
  { caption: number; captionY: number; title: number; kicker: number; label: number; number: number; quote: number }
> = {
  short: { caption: 64, captionY: 1360, title: 112, kicker: 30, label: 26, number: 240, quote: 76 },
  long: { caption: 46, captionY: 930, title: 96, kicker: 26, label: 22, number: 200, quote: 64 },
};

export const LOGO = logo as {
  owl: { w: number; h: number; seamX: number; seamRatio: number };
  wordmark: { w: number; h: number; splitX: number };
};

/** Max upscale for raster logo cut-outs (BRAND_BIBLE §3). */
export const LOGO_MAX_SCALE = 1.25;
