"""Music + SFX + mix for the MoneyShort (keyed to src/generated/short_timeline.json) -> public/short/mix.wav"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import synth as s

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(ROOT, "src/generated/short_timeline.json")))
DUR = TL["duration"]; s.init(DUR); SR = s.SR
Ln = TL["lines"]
L = lambda i: Ln[i]["t0"]; E = lambda i: Ln[i]["t1"]
Wd = lambda i, k: Ln[i]["words"][min(k, len(Ln[i]["words"]) - 1)]["t0"]
F = lambda fr: fr / 30.0
music, sfx, amb, put = s.music, s.sfx, s.amb, s.put

# ---------------- MUSIC
night = L(14) - F(8)
s.bed(0.0, L(9) - 0.2, ["C", "G", "Am", "F"], 112, arp=True, padv=0.14, bassv=0.3, beat_kick=True, arp_vel=0.24, bright=2600)
s.riser(Wd(2, 3), 1.6, 0.6); s.hit(Wd(2, 3), 0.7)
s.bed(L(9) - 0.2, L(11) - F(14), ["Dm", "Bb", "Gm", "A"], 128, padv=0.2, bassv=0.4, pulse=0.35, bright=1200)
s.hit(L(11) - F(14), 1.0)
s.bed(L(11) - F(14), L(12) - 0.1, ["F", "C"], 70, padv=0.3, bassv=0.15, pianov=0.25, bright=3000)
s.bed(L(12) - 0.1, L(13) - 0.1, ["C", "G", "Am", "F"], 120, arp=True, padv=0.12, bassv=0.3, beat_kick=True, arp_vel=0.24, bright=2600)
s.bed(L(13) - 0.1, night, ["Am9"], 60, padv=0.22, bassv=0.0, bright=900)
s.riser(night + 0.2, 1.8, 0.5); s.hit(night + 0.2, 0.9)
s.bed(night + 0.2, L(17) - F(6), ["Dm9", "Bbmaj7"], 66, bars_per_chord=1, padv=0.26, bassv=0.25, pianov=0.18, bright=900)
s.every(L(15), L(17), 0.9, lambda: s.heartbeat(0.4), buf=music)
s.bed(L(17) - F(6), L(19) - F(4), ["Dm", "Bb", "Gm", "A"], 104, arp=True, sparse=True, padv=0.2, bassv=0.3, pulse=0.3, arp_vel=0.2, bright=1400)
# accelerating final pulse
t = L(19) - F(4); flash = Wd(19, 9) + F(10)
while t < flash:
    prog = (t - L(19)) / max(0.1, flash - L(19))
    put(music, t, s.kick(0.45 + 0.3 * prog)); put(music, t, s.piano(62 + (2 if int(t * 10) % 2 else 0), 0.4, 0.15 + 0.2 * prog))
    t += max(0.11, 0.42 - 0.3 * prog)
s.bed(L(19) - F(4), flash, ["Dm"], 140, padv=0.3, bassv=0.4, bright=1800)
s.riser(flash, 2.4, 0.8); s.hit(flash, 1.1)
put(music, flash, s.chime(1046, 0.3))

# ---------------- SFX
cuts = [F(x) for x in (39, 114, 147, 201, 239, 293, 338, 397, 436, 468, 526, 573, 675, 753, 797, 864, 925, 971, 1075, 1149, 1199, 1344, 1457, 1575, 1617, 1637, 1686)]
for c in cuts: put(sfx, c - 0.12, s.whoosh(0.35, 500, 3500, 0.22))
flip = lambda t: (put(sfx, t, s.clink(1800, 0.25, 0.35)), put(sfx, t + 0.05, s.tick(0.4)))
# bag drop + catch
put(sfx, F(39) + 0.1, s.whoosh(0.45, 300, 2500, 0.4, rev=True)); put(sfx, F(39) + F(12), s.thump(0.8, 90, 0.35))
for i in range(6): put(sfx, F(39) + F(12) + i * 0.05, s.tear(0.15, 0.12), pan=(i - 3) / 4)
put(sfx, F(114) + F(8), s.pop_(0.4))
flip(Wd(1, 4))
# lottery
put(sfx, Wd(2, 3), s.chime(1568, 0.4)); put(sfx, Wd(2, 3) + 0.12, s.chime(2093, 0.35))
put(sfx, Wd(2, 3), s.crowd(2.0, 0.35, 400, 3000, 9)); put(sfx, Wd(2, 3), s.firework(0.35))
flip(F(239 + 12)); put(sfx, F(239 + 12), s.chime(1318, 0.3))
# car
put(sfx, F(293), s.engine(1.6, 70, 120, 0.55, 1500)); put(sfx, F(293) + 0.2, s.whoosh(1.0, 300, 2500, 0.45))
for k in range(3): put(sfx, F(338) + k * 0.45 + 0.3, s.tick(0.35))
put(sfx, F(397) + 0.4, s.creak(0.5, 0.25))
flip(F(436 + 8)); put(sfx, F(436 + 8), s.thump(0.5, 70, 0.3))
# mansion
put(sfx, F(468 + 4), s.thump(0.7, 60, 0.5)); put(sfx, F(468 + 14), s.thump(0.5, 80, 0.3)); put(sfx, Wd(5, 5), s.chime(1568, 0.3))
flip(Wd(5, 8) + F(2))
# yacht
put(amb, F(573), s.lp(s.noise(F(675 - 573) + 0.5), 700) * 0.12)
put(sfx, F(573) + 0.1, s.splash(0.35)); flip(Wd(6, 2)); flip(Wd(6, 5) + F(2))
# store
put(sfx, Wd(7, 6), s.knock(0.4)); put(sfx, Wd(7, 6) + 0.25, s.ping(0.3))
put(sfx, F(753), s.buzz(0.5, 0.15))
s.steps(F(757), F(797), -100, 450, s=2.2, vel=0.3, bright=900)
for k in range(5): put(sfx, L(8) + k * 0.33, s.chime(2637 if k % 2 else 2093, 0.22)); put(sfx, L(8) + k * 0.33 + 0.02, s.clink(2400, 0.3, 0.2))
# Mia
s.steps(F(864), F(900), 1250, 760, s=2.8, vel=0.4, bright=700, pan=0.3)
put(sfx, Wd(9, 3), s.thump(0.5, 70, 0.3))
put(sfx, L(10), s.whoosh(0.4, 600, 4000, 0.5)); put(sfx, L(10) + 0.3, s.buzz(0.4, 0.15))
cut = F(971) + F(Wd(10, 6) * 30 - Wd(10, 5) * 30 + 2)
for k in range(3): put(sfx, F(971) + k * 0.13, s.clink(3200, 0.08, 0.2))
put(sfx, cut, s.tear(0.35, 0.7)); put(sfx, cut, s.clink(4200, 0.25, 0.4))
put(sfx, L(11) - F(14), s.whoosh(1.2, 200, 1500, 0.6))
put(amb, L(11) - F(14), s.birds(L(12) - L(11) + 0.6, 0.18))
# back to store, bigger yacht
s.steps(F(1075 + 6), F(1149), 120, 520, s=2.0, stride=260, vel=0.35, bright=900)
put(sfx, F(1149), s.engine(2.2, 50, 60, 0.4, 600)); put(sfx, F(1149) + 0.3, s.crowd(1.2, 0.2, 400, 3000, 8))
# night
put(amb, night, s.rain(DUR - night, 0.25))
put(amb, L(14), s.hum(E(14) - L(14) + 0.5, 50, 0.2, 0.6, 300))
for i in range(3):
    t0 = F(1344) + i * (F(1455 - 1344) / 3); put(sfx, t0 + 0.05, s.ping(0.3)); put(sfx, t0 + F(1455 - 1344) / 3 * 0.6, s.thump(0.25, 60, 0.3))
for k in range(4): put(sfx, F(1457) + 0.4 + k * 0.85, s.thump(0.45, 75, 0.3))
tm0 = F(1575)
put(amb, tm0, s.hum(DUR - tm0, 70, 0.25, 0.5, 600))
s.steps(tm0, L(19), 0, 3000, s=1.0, stride=160, vel=0.3, bright=700)
t = L(19)
while t < flash:
    prog = (t - L(19)) / max(0.1, flash - L(19)); put(sfx, t, s.step(0.35, 800)); t += max(0.09, 0.26 - 0.17 * prog)
put(sfx, flash - 1.5, s.engine(1.6, 60, 160, 0.4, 1800))

# ---------------- MIX
music = s.reverb(s.music, 2.4, 0.25); sfx = s.reverb(s.sfx, 0.9, 0.1); amb = s.amb
narr, nsr = sf.read(os.path.join(ROOT, "public/short/narration.wav"), dtype="float32")
narr = resample_poly(narr, SR, nsr).astype(np.float32)
N = s.N; nar = np.zeros(N, np.float32); nar[: min(N, len(narr))] = narr[:N]
e = s.lp(np.abs(nar), 4.0, 1); e = np.clip(e / (np.percentile(e[e > 1e-4], 60) + 1e-6), 0, 1)
duck = (1 - 0.55 * e).astype(np.float32)
music = s.norm_rms(music, -24) * duck[:, None]
amb = s.norm_rms(amb, -33) * (1 - 0.3 * e)[:, None]
sfx = s.norm_rms(sfx, -27)
voice = s.hp(s.norm_rms(nar, -17.0), 70)
mix = music + amb + sfx + np.stack([voice, voice], 1)
mix = s.hp(mix.T, 35).T
peak = 10 ** (-1 / 20); mix = np.tanh(mix / peak * 0.9) * peak
end = int(DUR * SR); fade = int(0.25 * SR)
mix = mix[:end]; mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
sf.write(os.path.join(ROOT, "public/short/mix.wav"), mix.astype(np.float32), SR, subtype="PCM_16")
json.dump({"mix": True}, open(os.path.join(ROOT, "src/generated/short_meta.json"), "w"))
print(f"mix {DUR:.1f}s rms {20*np.log10(np.sqrt(np.mean(mix**2))):.1f} dBFS")
