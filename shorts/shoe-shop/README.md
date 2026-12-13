# Short: "He went to the shoe shop and…"

`release/shoe-shop-short.mp4`: a vertical Short, 1080×1920, 30 fps, about 43 s. It uses the same look and pipeline as `shorts/lent-book` v2. The characters are 2D cut-out cartoons inside lit 3D sets, with depth of field, warm practical lights, bloom and grain. Captions are small, sentence-case and 1–2 words long. Everything is made with code and free, open-source tools. There are no stock assets and no paid APIs.

**Story.** Tom's left foot is size 14 and his right foot is size 3. He tries 47 pairs and nothing fits. The salesman calls the manager, and the manager calls a famous shoe scientist. The scientist builds a perfect custom pair, and it costs $10,000. Tom leaves wearing one flip-flop and one boot, for $7.

| Layer | Tool (licence) |
|---|---|
| Narration | Kokoro-82M via `kokoro-onnx` (Apache-2.0). The narrator is a blend of 70% `am_puck` and 30% `am_fenrir` at speed 1.06. The salesman's two lines use `bm_george` |
| 3D | Three.js r170 (MIT), rendered headless in Chromium through Playwright. It uses PBR materials, an environment light, PCF soft shadows, and Bokeh, bloom and output passes |
| Characters | Canvas-drawn cut-outs. Faces have expressions, glasses, goggles, tears, wild or bald hair. Legs swap footwear by parameter: sneaker in any colour and size, bare foot, flip-flop, boot or dress shoe |
| Music and SFX | Synthesised in NumPy/SciPy with no samples: a 124 BPM loop, which drops out on the price reveal, and 21 effects |
| Mix and encode | pyloudnorm, −14 LUFS. FFmpeg encodes H.264 High at CRF 17 with AAC 192k |

## Build

```bash
cd shorts/shoe-shop
npm install
pip install kokoro-onnx soundfile scipy pyloudnorm
./scripts/build.sh            # -> out/shoe-shop-short.mp4
```

To preview single frames: `STILLS=out/check node scripts/render.mjs stills 1.0,9.4,33.6`

## Sets

- **Shop exterior.** The "SHOE PALACE" façade has a giant sneaker on the roof, a striped awning, display windows, a street, lamps and trees.
- **Shop interior.**
  - Walls of 3D sneakers and a fitting bench.
  - A "SIZE-O-MATIC" plate with a live display that shows `L: 14`, `R: 3` and `ERROR`.
  - A "PAIRS TRIED" chalkboard that counts to 47, and a shoe-box tower that topples.
  - The counter, the register, and a two-sided price tag.
- **Lab.**
  - A blueprint labelled "PROJECT: TOM'S FEET".
  - A spinning clock and a window that cycles from day to night for the "three days" time-lapse.
  - Glowing beakers, welding sparks, and the custom shoe being built.
- **Studio.** The custom pair under a spotlight: one huge shoe and one tiny shoe.
