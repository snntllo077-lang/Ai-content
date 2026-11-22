// Parses narration/script.ru.txt into beats of display/spoken word tokens.
import fs from 'node:fs';

const VOWELS = /[аеёиоуыэюяaeiouy]/gi;

export function syllables(s) {
  const m = s.match(VOWELS);
  return m ? m.length : 0.4; // consonant-only words («с», «в») are clitics
}

// Token: { w: display text (with trailing punctuation), spoken: what the narrator says }
export function tokenize(text) {
  const tokens = [];
  // Protect {display|spoken} groups so their spaces don't split.
  const re = /\{([^|}]+)\|([^}]+)\}([^\s]*)|(\S+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[4] !== undefined) {
      const raw = m[4];
      if (/^[—–-]$/.test(raw)) {
        // Free-standing dash: attach to previous token as punctuation.
        if (tokens.length) {
          tokens[tokens.length - 1].w += ' —';
          tokens[tokens.length - 1].spoken += ' —';
        }
        continue;
      }
      tokens.push({ w: raw, spoken: raw });
    } else {
      const display = m[1].replace(/ /g, ' ') + (m[3] || '');
      tokens.push({ w: display, spoken: m[2] + (m[3] || '') });
    }
  }
  return tokens;
}

export function parseScript(file) {
  const src = fs.readFileSync(file, 'utf8');
  const beats = [];
  let cur = null;
  for (const line of src.split(/\r?\n/)) {
    const l = line.trim();
    if (!l || (l.startsWith('#') && l.includes(' ') && !/^#[a-z]+$/.test(l))) continue;
    if (/^#[a-z]+$/.test(l)) {
      cur = { id: l.slice(1), text: '' };
      beats.push(cur);
      continue;
    }
    if (cur) cur.text += (cur.text ? ' ' : '') + l;
  }
  return beats.map((b) => ({ ...b, tokens: tokenize(b.text) }));
}

export const stripPunct = (s) => s.replace(/\u0301/g, '').replace(/[«»"“”„.,:;!?…()—–]/g, '').replace(/ /g, ' ').trim();
