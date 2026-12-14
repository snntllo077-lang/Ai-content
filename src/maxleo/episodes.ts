// Max & Leo: the three episodes, shot by shot, exactly as in the script.
// Text in "double quotes" is spoken by the shot's `speaker` (their mouth moves).
// sfx: `at` is seconds from shot start, or "w:<word>" = start of that word, or "end-0.3".
export type Sfx = { k: string; at: number | string; id?: string; vol?: number };
export type ShotDef = {
  id: string;
  text: string;
  speaker?: 'max' | 'leo';
  sfx?: Sfx[];
  hold?: number; // extra seconds after the line
  lead?: number; // silence before the line
  banner?: string;
};
export type EpisodeDef = { id: string; title: string; music: 'bouncy' | 'march' | 'quirky'; shots: ShotDef[] };

export const EPISODES: EpisodeDef[] = [
  {
    id: 'MaxLeo1',
    title: 'They Built a Plane From Junk',
    music: 'bouncy',
    shots: [
      { id: 'e1s1', text: 'Meet Max and Leo.', banner: 'THEY BUILT A PLANE\nFROM JUNK', sfx: [{ k: 'bass', at: 0 }], lead: 0.35, hold: 0.25 },
      { id: 'e1s2', text: 'Max wanted to fly.', sfx: [{ k: 'pop', at: 'w:wanted', id: 'pop' }] },
      { id: 'e1s3', text: 'Leo wanted lunch.', sfx: [{ k: 'pop', at: 'w:wanted', id: 'pop' }] },
      { id: 'e1s4', text: 'But Max had a plan:', sfx: [{ k: 'whoosh', at: 0.05 }] },
      { id: 'e1s5', text: 'a washing machine for an engine,', sfx: [{ k: 'pop', at: 'w:washing', id: 'pop' }, { k: 'thud', at: 'w:washing', vol: 0.5 }] },
      { id: 'e1s6', text: 'two doors for wings,', sfx: [{ k: 'pop', at: 'w:two', id: 'pop' }, { k: 'pop', at: 'w:wings,', id: 'pop2' }] },
      { id: 'e1s7', text: 'and a toilet seat to steer.', sfx: [{ k: 'pop', at: 'w:toilet', id: 'pop' }, { k: 'boing', at: 'w:steer.' }] },
      { id: 'e1s8', text: '"Is it safe?" asked Leo.', speaker: 'leo', sfx: [{ k: 'gulp', at: 'end-0.5' }] },
      { id: 'e1s9', text: '"Define safe," said Max.', speaker: 'max', sfx: [{ k: 'ding', at: 'w:safe,"', id: 'gleam' }] },
      { id: 'e1s10', text: 'On Friday, they started the engine.', sfx: [{ k: 'thump', at: 0.1 }, { k: 'engineStart', at: 'w:started', id: 'start' }] },
      { id: 'e1s11', text: 'The plane did not fly.', sfx: [{ k: 'engine', at: 0 }] },
      { id: 'e1s12', text: 'The house did move a little.', sfx: [{ k: 'rumble', at: 'w:move', id: 'move' }] },
      { id: 'e1s13', text: "Then it drove straight into Grandma's chicken coop.", sfx: [{ k: 'engine', at: 0, vol: 0.6 }, { k: 'crash', at: 'w:coop.', id: 'hit' }, { k: 'cluckPanic', at: 'w:coop.' }] },
      { id: 'e1s14', text: 'One chicken looked Max in the eye.', sfx: [{ k: 'cluck', at: 'w:eye.', id: 'cluck' }], hold: 0.2 },
      { id: 'e1s15', text: 'It never forgot.', banner: 'PART 2: 5 YEARS LATER', sfx: [{ k: 'cluck', at: 'w:forgot.' }, { k: 'cluck', at: 'end-0.55' }, { k: 'bass', at: 'end-1.1' }], hold: 1.3 },
    ],
  },
  {
    id: 'MaxLeo2',
    title: 'It Took Them 5 Years to Fly',
    music: 'march',
    shots: [
      { id: 'e2s1', text: 'Max and Leo crashed two hundred and twelve times.', banner: '212 CRASHES', sfx: [{ k: 'crash', at: 0 }], lead: 0.3 },
      { id: 'e2s2', text: 'All for one dream: to fly.', sfx: [{ k: 'chalk', at: 0.15 }] },
      { id: 'e2s3', text: 'Year one, they crashed.', sfx: [{ k: 'engine', at: 0, vol: 0.5 }, { k: 'crash', at: 'w:crashed.', id: 'hit' }] },
      { id: 'e2s4', text: 'Year two, they crashed faster.', sfx: [{ k: 'whoosh', at: 0.1 }, { k: 'splash', at: 'w:faster.', id: 'hit' }] },
      { id: 'e2s5', text: 'By year five, Leo wanted to be a dentist.', sfx: [{ k: 'page', at: 0.4 }, { k: 'page', at: 'w:dentist.', id: 'page' }] },
      { id: 'e2s6', text: '"One last try," said Max.', speaker: 'max', sfx: [{ k: 'clank', at: 0.25 }, { k: 'clank', at: 'end-0.4', id: 'clank' }] },
      { id: 'e2s7', text: 'They ran. The chicken ran too.', sfx: [{ k: 'engine', at: 0 }, { k: 'cluckPanic', at: 'w:chicken' }] },
      { id: 'e2s8', text: 'And then... the wheels left the ground.', sfx: [{ k: 'musicStop', at: 'w:wheels' }, { k: 'whoosh', at: 'w:left', vol: 0.4 }], hold: 0.4 },
      { id: 'e2s9', text: 'Leo cried. Max cried.', sfx: [{ k: 'wind', at: 0 }, { k: 'sob', at: 'w:cried.' }], lead: 0.5 },
      { id: 'e2s10', text: 'Nobody was steering.', sfx: [{ k: 'wind', at: 0 }, { k: 'creak', at: 0.4 }] },
      { id: 'e2s11', text: 'Above the clouds, they were finally free.', sfx: [{ k: 'musicSoft', at: 0 }], hold: 0.3 },
      { id: 'e2s12', text: 'Then someone knocked on the window.', sfx: [{ k: 'knock', at: 'w:knocked', id: 'knock' }, { k: 'knock', at: 'end-0.25', id: 'knock2' }] },
      { id: 'e2s13', text: 'It had been training for five years too.', banner: 'PART 3', sfx: [{ k: 'cluck', at: 0.2 }, { k: 'bass', at: 'end-1.0' }, { k: 'cluck', at: 'end-0.5' }], hold: 1.2 },
    ],
  },
  {
    id: 'MaxLeo3',
    title: 'Flying Got Boring. So They Fought',
    music: 'quirky',
    shots: [
      { id: 'e3s1', text: 'These two best friends are not speaking.', banner: 'ROCKET OR TANK?', sfx: [{ k: 'rip', at: 0 }], lead: 0.45 },
      { id: 'e3s2', text: 'It started when flying got boring.', sfx: [{ k: 'whoosh', at: 0, vol: 0.4 }, { k: 'yawn', at: 'w:boring.' }] },
      { id: 'e3s3', text: '"Clouds. Again," said Max.', speaker: 'max', sfx: [{ k: 'snore', at: 0 }] },
      { id: 'e3s4', text: 'Max wanted a rocket.', sfx: [{ k: 'pop', at: 'w:rocket.', id: 'pop' }] },
      { id: 'e3s5', text: 'Leo wanted a tank.', sfx: [{ k: 'pop', at: 'w:tank.', id: 'pop' }] },
      { id: 'e3s6', text: '"Tanks can\'t fall," said Leo.', speaker: 'leo', sfx: [{ k: 'thud', at: 0.15, id: 'sit' }] },
      { id: 'e3s7', text: '"Tanks can\'t go to the Moon," said Max.', speaker: 'max', sfx: [{ k: 'ding', at: 'w:Moon,"' }] },
      { id: 'e3s8', text: 'So they split the garage in half.', sfx: [{ k: 'tape', at: 0.2 }] },
      { id: 'e3s9', text: 'But there was only one roll of tape.', sfx: [{ k: 'stretch', at: 0.2 }] },
      { id: 'e3s10', text: 'The chicken took it.', sfx: [{ k: 'cluck', at: 'w:took', id: 'grab' }, { k: 'whoosh', at: 'w:took', vol: 0.6 }] },
      { id: 'e3s11', text: 'Now the chicken is the judge.', sfx: [{ k: 'gavel', at: 'w:judge.', id: 'bang' }, { k: 'gavel', at: 'end-0.2' }] },
      { id: 'e3s12', text: "But the chicken can't read. So you decide. Rocket or tank?", sfx: [{ k: 'tick', at: 'w:decide.', id: 'tick' }, { k: 'cluck', at: 'end-0.3' }], hold: 2.0 },
    ],
  },
];
