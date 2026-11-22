import React from 'react';
import { TransKind } from '../transitions/Transitions';
import { Blocks } from './Blocks';
import { Finale } from './Finale';
import { Height } from './Height';
import { Intro } from './Intro';
import { Khufu } from './Khufu';
import { Mural } from './Mural';
import { Myth } from './Myth';
import { Nile } from './Nile';
import { Outro } from './Outro';
import { Papyrus } from './Papyrus';
import { Ramp } from './Ramp';
import { Record } from './Record';
import { Twenty } from './Twenty';
import { Village } from './Village';
import { White } from './White';

export type SegmentDef = { key: string; beats: string[]; C: React.FC<{ t: number }>; out?: TransKind; at?: [number, number] };

// One segment per continuous shot. Every cut between segments has a visible cause:
// match (flame -> sun), sliding block, sand gust, film burn, page turn, water ripple, stamp.
export const SEGMENTS: SegmentDef[] = [
  { key: 'intro', beats: ['intro'], C: Intro, out: 'match' },
  { key: 'khufu', beats: ['khufu'], C: Khufu, out: 'block' },
  { key: 'height', beats: ['height'], C: Height, out: 'gust' },
  { key: 'blocks', beats: ['blocks'], C: Blocks, out: 'block' },
  { key: 'twenty', beats: ['twenty'], C: Twenty, out: 'gust' },
  { key: 'myth', beats: ['myth'], C: Myth, out: 'burn', at: [960, 470] },
  { key: 'village', beats: ['village', 'tombs', 'crews'], C: Village, out: 'page' },
  { key: 'papyrus', beats: ['papyrus', 'log'], C: Papyrus, out: 'page' },
  { key: 'nile', beats: ['nile', 'granite'], C: Nile, out: 'gust' },
  { key: 'mural', beats: ['mural', 'water', 'physics'], C: Mural, out: 'ripple', at: [1020, 714] },
  { key: 'ramp', beats: ['ramp', 'debate'], C: Ramp, out: 'block' },
  { key: 'white', beats: ['white'], C: White, out: 'gust' },
  { key: 'record', beats: ['record'], C: Record, out: 'stamp' },
  { key: 'finale', beats: ['finale'], C: Finale, out: 'gust' },
  { key: 'outro', beats: ['outro'], C: Outro },
];
