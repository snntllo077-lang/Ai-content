import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

export const SERIF = 'Cinzel';
export const BOOK = 'Cormorant Garamond';
export const SANS = 'Barlow Condensed';
export const MONO = 'IBM Plex Mono';

let loaded = false;
export const loadFonts = () => {
  if (loaded) return; loaded = true;
  for (const w of ['400', '600', '700']) loadFont({ family: SERIF, url: staticFile(`cinzel-latin-${w}-normal.woff2`), weight: w });
  for (const w of ['400', '500']) for (const s of ['normal', 'italic'] as const)
    loadFont({ family: BOOK, url: staticFile(`cormorant-garamond-latin-${w}-${s}.woff2`), weight: w, style: s });
  for (const w of ['300', '400', '500', '600']) loadFont({ family: SANS, url: staticFile(`barlow-condensed-latin-${w}-normal.woff2`), weight: w });
  for (const w of ['400', '500']) loadFont({ family: MONO, url: staticFile(`ibm-plex-mono-latin-${w}-normal.woff2`), weight: w });
};
