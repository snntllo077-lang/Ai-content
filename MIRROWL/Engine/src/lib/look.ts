// Per-video look. 'brand' is the Night Gold identity (BRAND_BIBLE.md) and the default.
// 'film' is the full-colour short-film look: a teal/orange split-tone grade over real colour, a deep-navy
// plate instead of black, telemetry cyan for reference data and Mars orange for the value that matters.
// First used on mars-climate-orbiter at the owner's request (2026-12-10); a storyboard opts in with "look": "film".
import gen from '../generated/project.json';
import { C } from './brand';

export type Look = 'brand' | 'film';
export const LOOK: Look = ((gen as { storyboard?: { look?: Look } }).storyboard?.look ?? 'brand') as Look;
export const FILM = LOOK === 'film';

export const A = FILM
  ? {
      hi: '#FFC24B', // key numbers, the caption's highlighted words (amber)
      hiDim: 'rgba(255,194,75,0.6)',
      hiSoft: '#F2A93B', // kickers, sub-labels, the "Source" chip
      hot: '#FF6A3D', // the value that matters: what actually happened (Mars orange)
      hotDeep: '#D9472A',
      cool: '#5AD7FF', // reference data: the plan, the model, the live signal (telemetry cyan)
      coolDeep: '#2C8FB8',
      silver: C.logoSilver,
      ivory: '#F4F1EA',
      bg0: '#0E1B33', // plate: deep navy pool of light...
      bg1: '#03060C', // ...falling off to near-black
      marker: 'rgba(255,194,75,0.55)',
      paper: 'sepia(0.1) brightness(0.97) contrast(1.08)',
      typeBg: 'saturate(1.1) blur(3px) brightness(0.6)',
      typeBgOpacity: 0.38,
    }
  : {
      hi: C.goldWarm,
      hiDim: 'rgba(212,175,106,0.6)',
      hiSoft: C.goldAntique,
      hot: C.goldWarm,
      hotDeep: C.goldAntique,
      cool: C.logoSilver,
      coolDeep: '#8f8c88',
      silver: C.logoSilver,
      ivory: C.ivory,
      bg0: C.charcoal,
      bg1: C.black,
      marker: 'rgba(212,175,106,0.62)',
      paper: 'sepia(0.32) brightness(0.88) contrast(1.1)',
      typeBg: 'grayscale(1) sepia(0.3) blur(3px) brightness(0.7)',
      typeBgOpacity: 0.22,
    };
