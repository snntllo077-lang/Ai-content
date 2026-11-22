import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';
import { FONT } from '../lib/brand';

// Montserrat 800 (subtitles) and 900 (labels), Cyrillic + Latin, loaded from /public before frame 0.
const RANGES: Record<string, string> = {
  cyrillic: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
  'cyrillic-ext': 'U+0460-052F, U+1C80-1C88, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F',
  latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  'latin-ext': 'U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
};

let started = false;
export const ensureFonts = () => {
  if (started) return;
  started = true;
  for (const [subset, unicodeRange] of Object.entries(RANGES)) {
    for (const weight of ['800', '900']) {
      loadFont({ family: FONT, url: staticFile(`fonts/montserrat-${subset}-${weight}-normal.woff2`), weight, unicodeRange, format: 'woff2' });
    }
  }
  // ≈ (and × ½) from the variable Google Fonts kit.
  for (const weight of ['800', '900']) {
    loadFont({ family: FONT, url: staticFile('fonts/montserrat-symbols.woff2'), weight, unicodeRange: 'U+00BD, U+00D7, U+2248', format: 'woff2' });
  }
};
