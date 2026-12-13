# Short: "He went to music school to be the best guitarist ever…"

`release/guitar-school-short.mp4` is a vertical Short: 1080×1920 at 30 fps, about 40 s long. It uses the same look and pipeline as `shorts/lent-book` v2 and `shorts/shoe-shop`: 2D cut-out characters inside lit 3D sets, depth of field, bloom and grain, with small 1–2 word captions. Everything is built from code with free, open-source tools.

**Story:**
- Tom joins music school, and the first three months are pain:
  - He breaks forty strings.
  - The teacher starts wearing earmuffs.
  - The school cat moves out with its suitcase.
- He practises every night, and the neighbours call the police twice.
- One year later the teacher notices that Tom has been holding the guitar upside down. Tom flips it and plays one chord, and every window in the school explodes.
- A record producer kicks the door open. Tom ends up playing sold-out stadiums, with the teacher in the front row still wearing earmuffs.
- Lesson: always check which way is up. On "up" the camera flips upside down.

| Layer | Tool (licence) |
|---|---|
| Narration | Kokoro-82M via `kokoro-onnx` (Apache-2.0). The narrator is a blend of `am_puck` and `am_fenrir`. The teacher's line uses `bm_george` |
| 3D | Three.js r170 (MIT), rendered headless in Chromium through Playwright |
| Music and SFX | Synthesised with NumPy/SciPy. New effects: a distorted power chord, string snaps, police sirens and a glass shatter. The music drops out from "upside down" until the big chord |
| Mix and encode | pyloudnorm at −14 LUFS. FFmpeg encodes H.264 High at CRF 17 with AAC 192k |

**Sets:**
- **School exterior.** The "ROCK ACADEMY" building has a giant guitar on the roof. Its windows shatter.
- **Classroom.** Acoustic foam, a chalkboard, amps, posters, a month calendar, a door the producer kicks open, and windows.
- **Bedroom at night.** A moon and a city skyline, with red and blue police lights flashing through the window.
- **Stadium.** An LED wall, a truss rig, lasers, confetti and a crowd.

**Build:** `cd shorts/guitar-school && npm install && ./scripts/build.sh`
