import { loadFont } from '@remotion/fonts';
import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { FONT } from '../lib/brand';

const faces: [string, string, string, string][] = [
  [FONT.serif, 'cormorant-garamond-latin-600-normal.woff2', '600', 'normal'],
  [FONT.serif, 'cormorant-garamond-latin-700-normal.woff2', '700', 'normal'],
  [FONT.serif, 'cormorant-garamond-latin-600-italic.woff2', '600', 'italic'],
  [FONT.sans, 'montserrat-latin-600-normal.woff2', '600', 'normal'],
  [FONT.sans, 'montserrat-latin-700-normal.woff2', '700', 'normal'],
  [FONT.sans, 'montserrat-latin-800-normal.woff2', '800', 'normal'],
];

export const fontsReady = Promise.all(
  faces.map(([family, file, weight, style]) => loadFont({ family, url: staticFile(`fonts/${file}`), weight, style })),
);

/** Block rendering until the brand fonts are loaded. */
export const useBrandFonts = () => {
  const [handle] = useState(() => delayRender('brand fonts'));
  useEffect(() => {
    fontsReady.then(() => continueRender(handle)).catch((e) => {
      throw e;
    });
  }, [handle]);
};
