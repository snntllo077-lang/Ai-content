// Dumps the shot list (ids + text) for the voice generator.
import fs from 'node:fs';
import { EPISODES } from '../src/maxleo/episodes';
fs.mkdirSync('out/ml', { recursive: true });
fs.writeFileSync('out/ml/script.json', JSON.stringify(EPISODES.map((e) => ({ id: e.id, shots: e.shots.map((s) => ({ id: s.id, text: s.text, speaker: s.speaker ?? null })) })), null, 1));
