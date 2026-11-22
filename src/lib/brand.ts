// BRAND block: every colour and string the film uses lives here.
export const W = 1920;
export const H = 1080;
export const FPS = 60;

export const C = {
  sand: '#E3B26B',
  sandShade: '#C9924F',
  sandWet: '#9C6B3C',
  limestone: '#F4E6C4',
  limestoneShade: '#DCC79C',
  casing: '#FBF6EA',
  casingShade: '#E6DCC6',
  nile: '#3A8FB7',
  nileShade: '#2C6F90',
  duskTop: '#3B3F7A',
  duskMid: '#C9637A',
  duskLow: '#F7B25E',
  night: '#142042',
  nightLift: '#1E2C57',
  ink: '#1A1410',
  accent: '#F2A93B',
  linen: '#F1EAD8',
  linenShade: '#D6CAB0',
  skin: '#A2623B',
  skinShade: '#83492A',
  gold: '#E9B93F',
  goldShade: '#B98A22',
  royalBlue: '#2E5FA8',
  granite: '#B9707A',
  graniteShade: '#93525C',
  wood: '#7A5230',
  woodShade: '#5C3B20',
  stampRed: '#C23A2B',
  papyrus: '#EBD8A6',
  papyrusShade: '#D2BC84',
  haze: '#F6EBD2',
};

// Sash colours for the crews (one per gang).
export const SASH = [C.duskMid, C.nile, C.accent, '#5E8C4A', C.royalBlue, C.duskTop];

export const INK_W = 4; // ink outline width, px

export const FONT = 'Montserrat';

// TEXT block: the only strings allowed on screen besides narration subtitles.
export const TEXT = {
  chapters: {
    khufu: ['ГЛАВА 1', 'Задумка фараона'],
    myth: ['ГЛАВА 2', 'Кто строил на самом деле'],
    papyrus: ['ГЛАВА 3', 'Дневник Мерера'],
    mural: ['ГЛАВА 4', 'Секрет мокрого песка'],
    ramp: ['ГЛАВА 5', 'Как поднимали камни'],
    white: ['ГЛАВА 6', 'Белая пирамида'],
  } as Record<string, [string, string]>,
  labels: ['146 М', '2,3 МЛН БЛОКОВ', '≈ 20 ЛЕТ', 'МИФ', 'ДЕНЬ 24', 'ДЕНЬ 25', 'ДЕНЬ 26', 'ДЕНЬ 27', 'ДЕНЬ 28', 'ДЕНЬ 29', '800+ КМ', 'ДО 80 ТОНН', '×½', '3 800+ ЛЕТ'],
  // Finale name tags: each must be a narration word of the finale beat.
  nameTags: ['МЕРЕР', 'ПЕКАРЬ', 'ЛОДОЧНИК', 'КАМЕНЩИК', 'ДРУЗЬЯ ХУФУ'],
};

// Reserved band for subtitles: nothing else may be drawn as text here.
export const SUB_BAND = { y0: 900, y1: 1080 };
export const SUB_Y = 985;
