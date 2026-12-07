"""print mid-shot frame numbers for a video: python3 scripts/odd_frames.py v01"""
import json, sys, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
v = sys.argv[1]; sc = json.load(open(f"{R}/script/odd/{v}.json")); tl = json.load(open(f"{R}/src/generated/odd_{v}.json"))
at = lambda c: round(tl["lines"][c[0]]["words"][min(c[1], len(tl["lines"][c[0]]["words"]) - 1)]["t0"] * 30)
st = [0] + [at(c) for c in sc["cuts"][1:]] + [round(tl["duration"] * 30)]
print(" ".join(str((st[i] + st[i + 1]) // 2) for i in range(len(st) - 1)))
