"""Procedural 3D short: "What if you lived in the age of dinosaurs?"

Run:  blender -b --factory-startup -P blender/dino.py -- [--still F ...] [--pct 67] [--samples 16]
Reads timing from src/generated/odd_v11.json + script/odd/v11.json (same cut rules as the Remotion kit)
and renders PNG frames to public/odd/v11/frames/NNNN.png (or stills to out/dino_stills/).
"""
import bpy, bmesh, json, math, os, random, sys
from math import sin, cos, pi, radians
from mathutils import Vector, Euler, noise

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default
EXPOFF = float(arg('--expoff', '-0.9'))
STILLS = [int(x) for x in arg('--still', '').split(',') if x]
PCT = int(arg('--pct', '67'))
SAMPLES = int(arg('--samples', '16'))
RANGE = arg('--range', '')

# ------------------------------------------------------------------ timing (mirrors kit.clock)
TL = json.load(open(f'{ROOT}/src/generated/odd_v11.json'))
SPEC = json.load(open(f'{ROOT}/script/odd/v11.json'))
FR = round(TL['duration'] * 30)
def Wd(i, k=0):
    ws = TL['lines'][i]['words']; return round(ws[min(k, len(ws) - 1)]['t0'] * 30)
CUTS = [0 if n == 0 else Wd(*c) for n, c in enumerate(SPEC['cuts'])]
def shot_of(f):
    i = max(k for k, s in enumerate(CUTS) if f >= s)
    e = CUTS[i + 1] if i + 1 < len(CUTS) else FR
    return i, f - CUTS[i], e - CUTS[i]

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def tw(f, f0, f1, a, b, ez=None):
    t = clamp((f - f0) / max(1e-6, f1 - f0)); t = ez(t) if ez else t; return a + (b - a) * t
def ease(t): return t * t * (3 - 2 * t)
def eout(t): return 1 - (1 - t) ** 3
def lerp(a, b, t): return a + (b - a) * t

# ------------------------------------------------------------------ reset
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
random.seed(7)

# ------------------------------------------------------------------ materials
def mat(name, col, rough=0.6, emit=None, es=0.0, bump=0.0, col2=None, nscale=4.0, metal=0.0, spec=0.5, alpha=1.0, trans=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if col2 or bump:
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = nscale; nz.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        if col2:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
            mx.inputs[6].default_value = (*col, 1); mx.inputs[7].default_value = (*col2, 1)
            ramp = nt.nodes.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value = 0.35; ramp.inputs['From Max'].default_value = 0.65
            nt.links.new(nz.outputs['Fac'], ramp.inputs['Value']); nt.links.new(ramp.outputs['Result'], mx.inputs[0])
            nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        if bump:
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
            nz2 = nt.nodes.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = nscale * 6
            nt.links.new(tc.outputs['Object'], nz2.inputs['Vector'])
            nt.links.new(nz2.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    if not col2: b.inputs['Base Color'].default_value = (*col, 1)
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    return m

M = {
    'ground': mat('ground', (0.09, 0.055, 0.02), 0.95, bump=0.4, col2=(0.04, 0.08, 0.015), nscale=0.08),
    'rock': mat('rock', (0.22, 0.20, 0.19), 0.85, bump=0.6, col2=(0.12, 0.11, 0.10), nscale=1.5),
    'bark': mat('bark', (0.12, 0.07, 0.04), 0.9, bump=0.5),
    'conifer': mat('conifer', (0.03, 0.10, 0.04), 0.8, col2=(0.05, 0.15, 0.05), nscale=3),
    'fern': mat('fern', (0.10, 0.32, 0.05), 0.6, col2=(0.18, 0.40, 0.06), nscale=2),
    'cycad': mat('cycad', (0.12, 0.28, 0.06), 0.6),
    'trike': mat('trike', (0.06, 0.10, 0.02), 0.6, bump=0.25, col2=(0.16, 0.09, 0.02), nscale=1.2),
    'frill': mat('frill', (0.55, 0.28, 0.10), 0.5, bump=0.2, col2=(0.30, 0.12, 0.06), nscale=2.5),
    'horn': mat('horn', (0.80, 0.74, 0.60), 0.4),
    'rex': mat('rex', (0.05, 0.07, 0.02), 0.5, bump=0.2, col2=(0.13, 0.06, 0.015), nscale=0.8),
    'teeth': mat('teeth', (0.90, 0.86, 0.72), 0.3),
    'mouth': mat('mouth', (0.35, 0.05, 0.05), 0.4),
    'eye': mat('eye', (0.9, 0.6, 0.05), 0.1, spec=1.0),
    'pupil': mat('pupil', (0.01, 0.01, 0.01), 0.05, spec=1.0),
    'skin': mat('skin', (0.62, 0.42, 0.30), 0.5),
    'shirt': mat('shirt', (0.05, 0.35, 0.40), 0.7),
    'pants': mat('pants', (0.03, 0.03, 0.05), 0.8),
    'hair': mat('hair', (0.06, 0.04, 0.03), 0.6),
    'fur': mat('fur', (0.30, 0.18, 0.09), 0.9, bump=0.6, col2=(0.45, 0.30, 0.15), nscale=6),
    'ptero': mat('ptero', (0.35, 0.22, 0.14), 0.6, col2=(0.50, 0.25, 0.12), nscale=2),
    'wing': mat('wing', (0.45, 0.25, 0.15), 0.6),
    'lava': mat('lava', (0.1, 0.02, 0.0), 0.5, emit=(1.0, 0.25, 0.02), es=25.0),
    'smoke': mat('smoke', (0.03, 0.028, 0.028), 1.0),
    'water': mat('water', (0.05, 0.10, 0.12), 0.02, spec=1.0),
    'astro': mat('astro', (0.08, 0.06, 0.05), 0.9, emit=(1.0, 0.45, 0.10), es=8.0),
    'trail': mat('trail', (0.0, 0.0, 0.0), 0.5, emit=(1.0, 0.55, 0.15), es=12.0),
    'nose': mat('nose', (0.05, 0.03, 0.03), 0.3),
}

def link(ob, coll=None):
    (coll or S.collection).objects.link(ob); return ob
def new_ob(name, me, m=None, coll=None):
    ob = bpy.data.objects.new(name, me)
    if m: me.materials.append(m)
    return link(ob, coll)
def shade_smooth(me):
    for p in me.polygons: p.use_smooth = True

def prim(kind, name, m, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), coll=None, seg=24, smooth=True, **kw):
    bm = bmesh.new()
    if kind == 'sphere': bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    elif kind == 'ico': bmesh.ops.create_icosphere(bm, subdivisions=kw.get('sub', 3), radius=1)
    elif kind == 'cone': bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=kw.get('r1', 1), radius2=kw.get('r2', 0), depth=kw.get('depth', 2))
    elif kind == 'cyl': bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=1, radius2=1, depth=2)
    elif kind == 'cube': bmesh.ops.create_cube(bm, size=2)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: shade_smooth(me)
    ob = new_ob(name, me, m, coll); ob.location = loc; ob.scale = scale; ob.rotation_euler = rot
    return ob

def skin(name, pts, edges, m, coll=None, sub=2):
    """pts: [(x,y,z,r)], edges: [(a,b)]. Skin + subsurf creature/limb mesh."""
    me = bpy.data.meshes.new(name); me.from_pydata([p[:3] for p in pts], edges, [])
    ob = new_ob(name, me, m, coll)
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    for i, p in enumerate(pts):
        r = p[3] if isinstance(p[3], tuple) else (p[3], p[3])
        me.skin_vertices[0].data[i].radius = r
    me.skin_vertices[0].data[0].use_root = True
    sd = ob.modifiers.new('sub', 'SUBSURF'); sd.levels = sub; sd.render_levels = sub
    return ob

def chain(n): return [(i, i + 1) for i in range(n - 1)]
def parent(ch, par, loc=None, rot=None):
    ch.parent = par
    if loc is not None: ch.location = loc
    if rot is not None: ch.rotation_euler = rot
    return ch
def empty(name, loc=(0, 0, 0), coll=None):
    e = bpy.data.objects.new(name, None); e.location = loc; return link(e, coll)

# ------------------------------------------------------------------ terrain
VOLC = Vector((60.0, 330.0))
def height(x, y):
    r = math.hypot(x, y)
    amp = 0.35 + 26.0 * ease(clamp((r - 35) / 160))
    h = noise.fractal(Vector((x / 70.0, y / 70.0, 0.3)), 1.0, 2.0, 4) * amp
    h += noise.noise(Vector((x / 9.0, y / 9.0, 1.7))) * 0.25
    dv = math.hypot(x - VOLC.x, y - VOLC.y)
    h += 95 * max(0.0, 1 - dv / 130) ** 1.6
    if dv < 14: h -= (14 - dv) * 1.2  # crater
    return h

def build_terrain(size=520, n=300):
    bm = bmesh.new(); step = size / n; idx = {}
    for j in range(n + 1):
        for i in range(n + 1):
            x = -size / 2 + i * step + 40; y = -size / 2 + j * step + 150
            idx[(i, j)] = bm.verts.new((x, y, height(x, y)))
    for j in range(n):
        for i in range(n):
            bm.faces.new((idx[(i, j)], idx[(i + 1, j)], idx[(i + 1, j + 1)], idx[(i, j + 1)]))
    me = bpy.data.meshes.new('terrain'); bm.to_mesh(me); bm.free(); shade_smooth(me)
    return new_ob('terrain', me, M['ground'])

# near detail terrain (1m grid) for the action areas, slightly above the coarse one
def build_near(x0, x1, y0, y1, step=0.75):
    bm = bmesh.new(); nx = int((x1 - x0) / step); ny = int((y1 - y0) / step); idx = {}
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = x0 + i * step; y = y0 + j * step
            idx[(i, j)] = bm.verts.new((x, y, height(x, y) + 0.02))
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((idx[(i, j)], idx[(i + 1, j)], idx[(i + 1, j + 1)], idx[(i, j + 1)]))
    me = bpy.data.meshes.new('near'); bm.to_mesh(me); bm.free(); shade_smooth(me)
    return new_ob('near', me, M['ground'])

build_terrain()
build_near(-45, 70, -30, 40)

# lava glow + smoke plume on the volcano
vtop = height(VOLC.x, VOLC.y + 16)
prim('cyl', 'lavapool', M['lava'], loc=(VOLC.x, VOLC.y, height(VOLC.x, VOLC.y) + 2), scale=(10, 10, 1.5))
for k in range(9):
    prim('ico', f'smoke{k}', M['smoke'], loc=(VOLC.x + k * 6 + random.uniform(-3, 3), VOLC.y + k * 3, vtop + 10 + k * 14), scale=[12 + k * 4] * 3, sub=2)
VLIGHT = bpy.data.lights.new('volc', 'POINT'); VLIGHT.energy = 2e6; VLIGHT.color = (1, 0.35, 0.08)
link(bpy.data.objects.new('volc', VLIGHT)).location = (VOLC.x, VOLC.y, height(VOLC.x, VOLC.y) + 12)

# ------------------------------------------------------------------ vegetation prototypes (instanced)
PROTO = bpy.data.collections.new('proto')
def proto(name):
    c = bpy.data.collections.new(name); return c
C_CON = proto('conifer'); C_FERN = proto('fern'); C_CYC = proto('cycad'); C_ROCK = proto('rock')
prim('cyl', 'trunk', M['bark'], loc=(0, 0, 3), scale=(0.25, 0.25, 3), coll=C_CON, seg=10)
for k in range(4):
    prim('cone', f'cone{k}', M['conifer'], loc=(0, 0, 4 + k * 2.4), scale=(1, 1, 1), coll=C_CON, seg=12, r1=2.6 - k * 0.55, r2=0.0, depth=3.6)
FERN_ROOT = empty('fernroot', coll=C_FERN)
for k in range(7):
    a = k / 7 * 2 * pi
    fr = prim('sphere', f'frond{k}', M['fern'], loc=(cos(a) * 0.55, sin(a) * 0.55, 0.32), scale=(0.65, 0.16, 0.035), rot=(0, -0.55, a), coll=C_FERN, seg=12)
    fr.parent = FERN_ROOT
prim('cyl', 'cytrunk', M['bark'], loc=(0, 0, 0.6), scale=(0.25, 0.25, 0.6), coll=C_CYC, seg=10)
for k in range(9):
    a = k / 9 * 2 * pi
    prim('sphere', f'cyleaf{k}', M['cycad'], loc=(cos(a) * 0.8, sin(a) * 0.8, 1.35), scale=(0.95, 0.12, 0.03), rot=(0, -0.35, a), coll=C_CYC, seg=10)
prim('ico', 'rockp', M['rock'], loc=(0, 0, 0.2), scale=(1, 0.8, 0.6), coll=C_ROCK, sub=2)

VEG = bpy.data.collections.new('veg'); S.collection.children.link(VEG)
def inst(c, x, y, s=1.0, rz=None, zoff=0.0):
    e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = c
    e.location = (x, y, height(x, y) + zoff); e.scale = (s, s, s); e.rotation_euler = (0, 0, rz if rz is not None else random.uniform(0, 2 * pi))
    VEG.objects.link(e); return e

def seg_d(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay; t = clamp(((px - ax) * vx + (py - ay) * vy) / max(1e-6, vx * vx + vy * vy))
    return math.hypot(px - ax - t * vx, py - ay - t * vy)
SIGHT = [  # camera paths / sight lines kept free of undergrowth: (ax, ay, bx, by, radius)
    (1.6, -1.4, 8, -14, 2.2), (-25.5, -31.5, -12, -5, 3.0), (30, 0.3, 50, 0.3, 1.8), (1.0, -2.1, 2.4, -0.2, 1.0),
    (-0.6, 2.6, 2, 14, 2.6), (-35.5, -1.5, -30, 9, 4.0), (6.6, -6.0, 5, -5, 1.1), (0, -2.6, 2, 4, 2.0), (6, -2, 3, 16, 3.0)]
def clear(x, y, tree=True):
    if math.hypot(x, y) < (12 if tree else 2.0): return False
    if not tree and any(seg_d(x, y, *z[:4]) < z[4] for z in SIGHT): return False
    if abs(y - 18) < (6 if tree else 4) and -60 < x < 60: return False         # herd corridor
    if tree and 30 < x < 75 and abs(y) < 4.5: return False                   # forest dolly path
    if tree and -44 < x < -16 and -10 < y < 13: return False                 # T-rex clearing
    if tree and -50 < x < -10 and -45 < y < -12: return False                # timelapse lookout
    if math.hypot(x - 5, y + 5) < (5 if tree else 1.4): return False          # burrow
    if math.hypot(x - VOLC.x, y - VOLC.y) < 120: return False
    return True

for _ in range(2600):
    x = random.uniform(-160, 230); y = random.uniform(-90, 260)
    if clear(x, y): inst(C_CON, x, y, random.uniform(0.8, 1.5))
for _ in range(500):   # dense forest wall around dolly path + T-rex tree line
    x = random.uniform(28, 80); y = random.uniform(-14, 14)
    if clear(x, y): inst(C_CON, x, y, random.uniform(0.7, 1.3))
for _ in range(220):
    x = random.uniform(-48, -12); y = random.uniform(11, 26)
    if clear(x, y): inst(C_CON, x, y, random.uniform(0.9, 1.5))
for _ in range(2600):
    x = random.uniform(-60, 90); y = random.uniform(-45, 45)
    if clear(x, y, tree=False): inst(C_FERN, x, y, random.uniform(0.45, 1.0))
for _ in range(300):
    x = random.uniform(-60, 90); y = random.uniform(-45, 45)
    if clear(x, y, tree=False): inst(C_CYC, x, y, random.uniform(0.8, 1.5))
for _ in range(300):
    x = random.uniform(-80, 120); y = random.uniform(-60, 120)
    if clear(x, y, tree=False): inst(C_ROCK, x, y, random.uniform(0.3, 1.4), zoff=-0.1)
# hand-placed ferns around the wake-up spot and in foregrounds
for (x, y, s) in [(1.3, 0.9, 0.8), (-1.2, 1.0, 0.9), (-1.6, -0.6, 0.8), (-0.4, 1.9, 1.0),
                  (0.6, 7.2, 1.0), (-1.8, 7.0, 0.9), (-33.5, 0.4, 0.9), (-26.8, 1.0, 0.8), (3.6, -3.8, 0.7), (6.6, -4.0, 0.6)]:
    inst(C_FERN, x, y, s)
inst(C_ROCK, -21.5, -23.5, 2.4, zoff=-0.4)   # lookout rock

# ------------------------------------------------------------------ creatures
CHAR = bpy.data.collections.new('chars'); S.collection.children.link(CHAR)

def make_trike(n):
    root = empty(f'trike{n}', coll=CHAR)
    body = skin(f'tbody{n}', [(-3.2, 0, 1.25, 0.12), (-2.2, 0, 1.65, 0.45), (-1.0, 0, 1.95, 0.95), (0.2, 0, 2.0, 1.05), (1.2, 0, 1.8, 0.85), (1.9, 0, 1.6, 0.55)], chain(6), M['trike'], CHAR)
    parent(body, root)
    head = empty(f'thead{n}', loc=(1.9, 0, 1.6), coll=CHAR); parent(head, root, (1.9, 0, 1.6))
    sk = skin(f'tskull{n}', [(0.0, 0, 0, 0.55), (0.8, 0, -0.15, 0.45), (1.5, 0, -0.45, 0.25), (1.75, 0, -0.6, 0.12)], chain(4), M['trike'], CHAR); parent(sk, head, (0, 0, 0))
    fr = prim('sphere', f'tfrill{n}', M['frill'], scale=(0.12, 1.25, 1.05), rot=(0, radians(-35), 0), coll=CHAR); parent(fr, head, (-0.15, 0, 0.55), (0, radians(-35), 0))
    for s in (-1, 1):
        h = prim('cone', f'thorn{n}{s}', M['horn'], coll=CHAR, seg=10, r1=0.11, r2=0.0, depth=1.1); parent(h, head, (0.75, s * 0.28, 0.45), (0, radians(60), 0))
        e = prim('sphere', f'teye{n}{s}', M['pupil'], scale=(0.07,) * 3, coll=CHAR, seg=10); parent(e, head, (0.55, s * 0.36, 0.22))
    nh = prim('cone', f'tnose{n}', M['horn'], coll=CHAR, seg=10, r1=0.08, r2=0.0, depth=0.35); parent(nh, head, (1.45, 0, -0.2), (0, radians(40), 0))
    beak = prim('cone', f'tbeak{n}', M['horn'], coll=CHAR, seg=10, r1=0.14, r2=0.02, depth=0.35); parent(beak, head, (1.85, 0, -0.65), (0, radians(110), 0))
    legs = []
    for (lx, ly, top) in [(1.1, 0.62, 1.55), (1.1, -0.62, 1.55), (-1.0, 0.7, 1.7), (-1.0, -0.7, 1.7)]:
        lg = empty(f'tleg{n}{lx}{ly}', coll=CHAR); parent(lg, root, (lx, ly, top))
        m = skin(f'tlegm{n}{lx}{ly}', [(0, 0, 0, 0.42), (0.05, 0, -top * 0.55, 0.3), (0.0, 0, -top + 0.12, 0.26), (0.15, 0, -top + 0.05, 0.24)], chain(4), M['trike'], CHAR)
        parent(m, lg, (0, 0, 0)); legs.append(lg)
    root.scale = (1.25,) * 3
    return dict(root=root, head=head, legs=legs, body=body)

def make_rex():
    root = empty('rex', coll=CHAR)
    body = skin('rbody', [(-6.5, 0, 2.6, 0.1), (-4.5, 0, 3.0, 0.42), (-2.2, 0, 3.35, 0.95), (-0.4, 0, 3.55, 1.25), (1.0, 0, 3.75, 1.0), (1.9, 0, 4.25, 0.62)], chain(6), M['rex'], CHAR)
    parent(body, root)
    neck = empty('rneck', coll=CHAR); parent(neck, root, (1.9, 0, 4.25))
    sk = skin('rskull', [(0, 0, 0.1, (0.62, 0.55)), (0.9, 0, 0.18, (0.62, 0.5)), (1.8, 0, 0.0, (0.42, 0.36)), (2.25, 0, -0.08, (0.28, 0.25))], chain(4), M['rex'], CHAR); parent(sk, neck, (0, 0, 0))
    jaw = empty('rjaw', coll=CHAR); parent(jaw, neck, (0.2, 0, -0.25))
    jm = skin('rjawm', [(0, 0, 0, (0.45, 0.32)), (1.0, 0, -0.15, (0.4, 0.22)), (1.95, 0, -0.18, (0.24, 0.14))], chain(3), M['rex'], CHAR); parent(jm, jaw, (0, 0, 0))
    mo = prim('sphere', 'rmouth', M['mouth'], scale=(0.95, 0.3, 0.12), coll=CHAR); parent(mo, jaw, (1.05, 0, 0.02))
    for k in range(9):
        for s in (-1, 1):
            t = prim('cone', f'rtu{k}{s}', M['teeth'], coll=CHAR, seg=6, r1=0.05, r2=0.0, depth=0.2); parent(t, neck, (0.55 + k * 0.19, s * (0.33 - k * 0.012), -0.3), (pi, 0, 0))
            t2 = prim('cone', f'rtl{k}{s}', M['teeth'], coll=CHAR, seg=6, r1=0.04, r2=0.0, depth=0.15); parent(t2, jaw, (0.4 + k * 0.17, s * (0.25 - k * 0.008), 0.12))
    for s in (-1, 1):
        e = prim('sphere', f'reye{s}', M['eye'], scale=(0.11,) * 3, coll=CHAR, seg=12); parent(e, neck, (0.75, s * 0.47, 0.35))
        p = prim('sphere', f'rpup{s}', M['pupil'], scale=(0.03, 0.06, 0.085), coll=CHAR, seg=10); parent(p, neck, (0.8, s * 0.56, 0.35))
        br = prim('sphere', f'rbrow{s}', M['rex'], scale=(0.3, 0.12, 0.08), coll=CHAR, seg=10); parent(br, neck, (0.72, s * 0.44, 0.5), (0, 0, s * 0.2))
    legs = []
    for s in (-1, 1):
        lg = empty(f'rleg{s}', coll=CHAR); parent(lg, root, (-0.9, s * 0.85, 3.1))
        m = skin(f'rlegm{s}', [(0, 0, 0, 0.75), (0.7, 0, -1.4, 0.45), (-0.2, 0, -2.5, 0.28), (0.2, 0, -3.0, 0.22), (0.9, 0, -3.05, 0.17)], chain(5), M['rex'], CHAR)
        parent(m, lg, (0, 0, 0)); legs.append(lg)
        arm = skin(f'rarm{s}', [(0, 0, 0, 0.16), (0.3, 0, -0.35, 0.1), (0.55, 0, -0.3, 0.07)], chain(3), M['rex'], CHAR); parent(arm, root, (1.2, s * 0.8, 3.2))
    root.scale = (1.15,) * 3
    return dict(root=root, neck=neck, jaw=jaw, legs=legs)

def make_human():
    root = empty('human', coll=CHAR)
    hip = empty('hhip', coll=CHAR); parent(hip, root, (0, 0, 0.92))
    torso = skin('htorso', [(0, 0, 0, (0.17, 0.12)), (0, 0, 0.3, (0.2, 0.13)), (0, 0, 0.52, (0.21, 0.13)), (0, 0, 0.62, 0.06)], chain(4), M['shirt'], CHAR); parent(torso, hip, (0, 0, 0))
    neck = empty('hneck', coll=CHAR); parent(neck, hip, (0, 0, 0.62))
    head = prim('sphere', 'hhead', M['skin'], scale=(0.12, 0.11, 0.135), coll=CHAR, seg=20); parent(head, neck, (0.01, 0, 0.13))
    hair = prim('sphere', 'hhair', M['hair'], scale=(0.125, 0.115, 0.1), coll=CHAR, seg=20); parent(hair, neck, (-0.015, 0, 0.18))
    for s in (-1, 1):
        e = prim('sphere', f'heye{s}', M['pupil'], scale=(0.016,) * 3, coll=CHAR, seg=8); parent(e, neck, (0.115, s * 0.04, 0.15))
    nose = prim('sphere', 'hnose', M['skin'], scale=(0.03, 0.02, 0.025), coll=CHAR, seg=8); parent(nose, neck, (0.13, 0, 0.12))
    arms, legs = [], []
    for s in (-1, 1):
        a = empty(f'harm{s}', coll=CHAR); parent(a, hip, (0, s * 0.24, 0.5))
        am = skin(f'harmm{s}', [(0, 0, 0, 0.065), (0, 0, -0.3, 0.055), (0.02, 0, -0.55, 0.05)], chain(3), M['shirt'], CHAR); parent(am, a, (0, 0, 0))
        hd = prim('sphere', f'hhand{s}', M['skin'], scale=(0.05,) * 3, coll=CHAR, seg=10); parent(hd, a, (0.02, 0, -0.6))
        arms.append(a)
        l = empty(f'hleg{s}', coll=CHAR); parent(l, hip, (0, s * 0.1, 0))
        lm = skin(f'hlegm{s}', [(0, 0, 0, 0.09), (0, 0, -0.45, 0.07), (0, 0, -0.85, 0.06), (0.12, 0, -0.9, 0.055)], chain(4), M['pants'], CHAR); parent(lm, l, (0, 0, 0))
        legs.append(l)
    return dict(root=root, hip=hip, neck=neck, arms=arms, legs=legs)

def make_ptero(n):
    root = empty(f'ptero{n}', coll=CHAR)
    b = prim('sphere', f'pb{n}', M['ptero'], scale=(0.9, 0.22, 0.22), coll=CHAR, seg=14); parent(b, root, (0, 0, 0))
    h = prim('cone', f'ph{n}', M['ptero'], coll=CHAR, seg=10, r1=0.18, r2=0.0, depth=1.4); parent(h, root, (1.3, 0, 0.05), (0, radians(90), 0))
    c = prim('cone', f'pc{n}', M['frill'], coll=CHAR, seg=8, r1=0.12, r2=0.0, depth=0.9); parent(c, root, (0.6, 0, 0.3), (0, radians(-60), 0))
    wings = []
    for s in (-1, 1):
        w = empty(f'pw{n}{s}', coll=CHAR); parent(w, root, (0.2, s * 0.15, 0))
        me = bpy.data.meshes.new(f'pwm{n}{s}'); me.from_pydata([(0.5, 0, 0), (-0.6, 0, 0), (0.1, s * 3.4, 0.2), (-0.4, s * 1.6, 0)], [], [(0, 2, 3, 1)])
        wm = new_ob(f'pwo{n}{s}', me, M['wing'], CHAR); sol = wm.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.04
        parent(wm, w, (0, 0, 0)); wings.append(w)
    return dict(root=root, wings=wings)

def make_mammal(n):
    root = empty(f'mam{n}', coll=CHAR)
    b = prim('sphere', f'mb{n}', M['fur'], scale=(0.13, 0.08, 0.075), coll=CHAR, seg=16); parent(b, root, (0, 0, 0.075))
    h = prim('sphere', f'mh{n}', M['fur'], scale=(0.065, 0.055, 0.055), coll=CHAR, seg=14); parent(h, root, (0.13, 0, 0.11))
    sn = prim('sphere', f'ms{n}', M['nose'], scale=(0.015,) * 3, coll=CHAR, seg=8); parent(sn, root, (0.195, 0, 0.105))
    for s in (-1, 1):
        e = prim('sphere', f'me{n}{s}', M['pupil'], scale=(0.012,) * 3, coll=CHAR, seg=8); parent(e, root, (0.17, s * 0.03, 0.125))
        ear = prim('sphere', f'mear{n}{s}', M['fur'], scale=(0.012, 0.025, 0.03), coll=CHAR, seg=8); parent(ear, root, (0.11, s * 0.04, 0.165))
    t = skin(f'mt{n}', [(-0.12, 0, 0.06, 0.02), (-0.28, 0, 0.03, 0.012), (-0.38, 0, 0.06, 0.008)], chain(3), M['fur'], CHAR, sub=1); parent(t, root, (0, 0, 0))
    root.scale = (1.6,) * 3
    return dict(root=root)

TRIKES = [make_trike(n) for n in range(4)]
REX = make_rex()
HUM = make_human()
PTEROS = [make_ptero(n) for n in range(3)]
MAMS = [make_mammal(n) for n in range(3)]

# burrow + log + puddle
BUR = Vector((5.0, -5.0, height(5.0, -5.0)))
prim('sphere', 'burrowhole', M['nose'], loc=(BUR.x, BUR.y, BUR.z + 0.02), scale=(0.32, 0.26, 0.05), seg=20)
prim('ico', 'burrowmound', M['ground'], loc=(BUR.x + 0.1, BUR.y + 0.35, BUR.z - 0.05), scale=(0.45, 0.3, 0.12), sub=2)
prim('cyl', 'log', M['bark'], loc=(BUR.x - 0.8, BUR.y + 1.1, BUR.z + 0.25), scale=(0.28, 0.28, 1.8), rot=(radians(90), 0, radians(20)), seg=14)
PUD = prim('cyl', 'puddle', M['water'], loc=(1.6, -1.2, height(1.6, -1.2) + 0.03), scale=(0.7, 0.55, 0.01), seg=40, smooth=False)
me = PUD.data
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=60, y_segments=60, size=1.0); me2 = bpy.data.meshes.new('pudg'); bm.to_mesh(me2); bm.free()
bm = bmesh.new(); bm.from_mesh(me2)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.length > 0.98], context='VERTS'); bm.to_mesh(me2); bm.free()
PUD.data = me2; me2.materials.append(M['water']); PUD.scale = (0.75, 0.6, 1)
WAVE = PUD.modifiers.new('wave', 'WAVE'); WAVE.height = 0.0; WAVE.width = 0.18; WAVE.narrowness = 1.2; WAVE.speed = 0.04; WAVE.use_normal = False

# asteroid
AST = prim('ico', 'asteroid', M['astro'], scale=(14, 12, 13), sub=3)
AST.modifiers.new('d', 'DISPLACE').strength = 1.2
AST.modifiers['d'].texture = bpy.data.textures.new('astex', 'CLOUDS')
TRAIL = prim('cone', 'trail', M['trail'], seg=24, r1=13, r2=0.0, depth=160)
TRAIL.parent = AST; TRAIL.location = (0, 0, 80 / 13); TRAIL.scale = (1 / 14, 1 / 12, 1 / 13)
ALIGHT = bpy.data.lights.new('astl', 'POINT'); ALIGHT.energy = 0; ALIGHT.color = (1, 0.6, 0.3)
ALO = link(bpy.data.objects.new('astl', ALIGHT)); ALO.parent = AST

# ------------------------------------------------------------------ world, sun, moon
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True
wn = W.node_tree; bg = wn.nodes['Background']
SKY = wn.nodes.new('ShaderNodeTexSky'); SKY.sky_type = 'NISHITA'; SKY.sun_disc = True; SKY.altitude = 200; SKY.air_density = 1.2; SKY.dust_density = 2.0
wn.links.new(SKY.outputs['Color'], bg.inputs['Color'])
SUN = bpy.data.lights.new('sun', 'SUN'); SUN.angle = radians(2)
SUNO = link(bpy.data.objects.new('sun', SUN))
MOON = bpy.data.lights.new('moon', 'SUN'); MOON.color = (0.55, 0.65, 1.0); MOON.angle = radians(3)
MOONO = link(bpy.data.objects.new('moon', MOON)); MOONO.rotation_euler = (radians(50), 0, radians(-30))

def set_sun(elev, rot, strength=1.0, sky=1.0, moon=0.0, exp=0.0):
    S.view_settings.exposure = exp + (EXPOFF if elev > 10 else 0.0)
    SKY.sun_elevation = radians(elev); SKY.sun_rotation = radians(rot)
    SUNO.rotation_euler = Euler((radians(90 - elev), 0, radians(rot) + pi / 2))
    SUN.energy = max(0.0, 4.0 * strength * clamp((elev + 2) / 12))
    warm = clamp(elev / 25)
    SUN.color = (1.0, lerp(0.55, 0.95, warm), lerp(0.30, 0.88, warm))
    bg.inputs['Strength'].default_value = sky
    MOON.energy = moon

# ------------------------------------------------------------------ cameras
def cam(name, lens=24):
    c = bpy.data.cameras.new(name); c.lens = lens; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.clip_end = 2000; c.clip_start = 0.05
    return link(bpy.data.objects.new(name, c))
CAM = cam('cam')
S.camera = CAM
def look(pos, target, roll=0.0, lens=None, shake=0.0, f=0):
    p = Vector(pos)
    if shake:
        p += Vector((noise.noise(Vector((f * 0.7, 0, 0))), noise.noise(Vector((0, f * 0.7, 0))), noise.noise(Vector((0, 0, f * 0.7))))) * shake
    CAM.location = p
    d = Vector(target) - p
    q = d.to_track_quat('-Z', 'Y'); e = q.to_euler(); e.rotate_axis('Z', roll)
    CAM.rotation_euler = e
    if lens: CAM.data.lens = lens
def dof(on, dist=1.0, fs=2.8):
    CAM.data.dof.use_dof = on; CAM.data.dof.focus_distance = dist; CAM.data.dof.aperture_fstop = fs

# ------------------------------------------------------------------ poses
def place(ob, x, y, zoff=0.0, yaw=0.0):
    ob.location = (x, y, height(x, y) + zoff); ob.rotation_euler = (0, 0, yaw)

def trike_walk(T, x, y, yaw, ph, f):
    place(T['root'], x, y, 0.0 + abs(sin(ph)) * 0.05, yaw)
    for k, lg in enumerate(T['legs']):
        o = [0, pi, pi, 0][k]
        lg.rotation_euler = (0, sin(ph + o) * 0.35, 0)
    T['head'].rotation_euler = (0, sin(ph * 2) * 0.05 + 0.05, sin(f / 23 + x) * 0.12)

def rex_pose(x, y, yaw, ph, jaw=0.0, headpitch=0.0, headyaw=0.0, lean=0.0):
    place(REX['root'], x, y, abs(sin(ph)) * 0.12 - 0.3, yaw)
    REX['root'].rotation_euler = (0, lean, yaw)
    REX['legs'][0].rotation_euler = (0, sin(ph) * 0.45, 0)
    REX['legs'][1].rotation_euler = (0, -sin(ph) * 0.45, 0)
    REX['neck'].rotation_euler = (0, headpitch, headyaw)
    REX['jaw'].rotation_euler = (0, jaw, 0)

def human_pose(x, y, yaw, kind='stand', t=0.0, f=0, zoff=0.0):
    place(HUM['root'], x, y, zoff, yaw)
    hip, neck = HUM['hip'], HUM['neck']
    a0, a1 = HUM['arms']; l0, l1 = HUM['legs']
    hip.location = (0, 0, 0.92); hip.rotation_euler = (0, 0, 0); neck.rotation_euler = (0, 0, 0)
    for a in HUM['arms']: a.rotation_euler = (0, 0, 0)
    for l in HUM['legs']: l.rotation_euler = (0, 0, 0)
    if kind == 'lie':     # t: 0 lying on back → 1 sitting up
        hip.location = (0, 0, 0.12)
        hip.rotation_euler = (0, lerp(-pi / 2 + 0.05, -0.15, t), 0)
        for l in HUM['legs']: l.rotation_euler = (0, lerp(pi / 2 - 0.05, pi / 2 + 0.1, t), 0)
        a0.rotation_euler = (lerp(0.2, 0.3, t), lerp(0, -0.6, t), 0); a1.rotation_euler = (lerp(-0.2, -0.3, t), lerp(0, -0.6, t), 0)
        neck.rotation_euler = (0, lerp(0.2, 0.15, t), sin(f / 12) * 0.4 * t)
    elif kind == 'stand':
        a0.rotation_euler = (0.08, 0.05 * sin(f / 20), 0); a1.rotation_euler = (-0.08, -0.05 * sin(f / 20), 0)
        neck.rotation_euler = (0, -t * 0.5, 0)
    elif kind == 'crouch':
        hip.location = (0, 0, 0.5)
        hip.rotation_euler = (0, 0.5, 0)
        for l in HUM['legs']: l.rotation_euler = (0, -1.6, 0)
        a0.rotation_euler = (0.2, -1.2, 0); a1.rotation_euler = (-0.2, -1.2, 0)
        neck.rotation_euler = (0, -0.4 - t * 0.4, 0)
    elif kind == 'lookup':
        a0.rotation_euler = (0.15, 0, 0); a1.rotation_euler = (-0.15, 0, 0)
        neck.rotation_euler = (0, -0.7, 0)

def ptero_fly(P, cx, cy, cz, r, ang, f, n):
    x = cx + cos(ang) * r; y = cy + sin(ang) * r
    P['root'].location = (x, y, cz + sin(f / 20 + n) * 2)
    P['root'].rotation_euler = (radians(-20) * (1 if r > 0 else -1), 0, ang + pi / 2)
    fl = sin(f / 4 + n * 2) * 0.6
    P['wings'][0].rotation_euler = (fl, 0, 0); P['wings'][1].rotation_euler = (-fl, 0, 0)

def hide(objs, h):
    for o in objs:
        o.hide_render = h
        for c in o.children_recursive: c.hide_render = h
def show_only(trikes=False, rex=False, human=True, pteros=False, mams=False, ast=False):
    for T in TRIKES: hide([T['root']], not trikes)
    hide([REX['root']], not rex); hide([HUM['root']], not human)
    for P in PTEROS: hide([P['root']], not pteros)
    for Mm in MAMS: hide([Mm['root']], not mams)
    hide([AST], not ast); ALIGHT.energy = 0 if not ast else ALIGHT.energy

FERN_SWAY = FERN_ROOT
def sway(f, amt=0.06):
    FERN_SWAY.rotation_euler = (sin(f / 17) * amt, cos(f / 23) * amt, 0)

# ------------------------------------------------------------------ shots
def shot(f):
    i, lf, ln = shot_of(f)
    u = lf / max(1, ln)
    sway(f)
    dof(False); WAVE.height = 0.0
    hide([PUD], i != 3)
    if i == 0:    # wake up at dawn in the ferns; camera pulls back to reveal the valley + volcano
        set_sun(3.0, 200, 1.0, 1.0)
        show_only(pteros=True)
        human_pose(0, 0, radians(90), 'lie', tw(lf, 18, 52, 0, 1, ease), f)
        for n, P in enumerate(PTEROS): ptero_fly(P, 20 + n * 15, 90, 35 + n * 6, 25 + n * 8, f / 60 + n * 2, f, n)
        k = ease(u)
        look((lerp(1.6, 6, k), lerp(-1.4, -11, k), lerp(1.2, 5.0, k)), (lerp(0.0, 1.5, k * k), lerp(0.3, 25, k * k), lerp(0.3, 4.5, k * k)), lens=lerp(30, 20, k))
    elif i == 1:  # time-lapse: the sun races across the sky
        el = sin(pi * u) * 58 - 3
        set_sun(el, lerp(120, 300, u), 0.8, 0.6, exp=-0.6)
        show_only(pteros=True)
        human_pose(-21.5, -23.5, radians(70), 'stand', 0.3, f, zoff=1.0)
        for n, P in enumerate(PTEROS): ptero_fly(P, 0, 40, 30 + n * 5, 30 + n * 10, f / 40 + n * 2, f, n)
        look((-25.5, -31.5, 2.9), (-5, 20, 12), lens=18)
    elif i == 2:  # forest dolly: conifers, ferns, almost no grass
        set_sun(42, 200, 0.9, 0.7, exp=0.5)
        show_only(human=False)
        x = lerp(32, 46, ease(u))
        look((x, 0.3, height(x, 0) + 1.6), (x + 10, -0.8, height(x + 10, 0) + 1.2), lens=20)
    elif i == 3:  # the ground shakes: puddle ripples, human feet behind
        set_sun(40, 230, 0.8, 0.6, exp=-0.5)
        show_only()
        hits = [Wd(3, 0), Wd(3, 2), Wd(3, 4)]
        last = max([h for h in hits if f >= h] or [-99])
        WAVE.height = 0.02 * max(0.0, 1 - (f - last) / 25) if last > 0 else 0.0
        WAVE.time_offset = -(f - last)
        human_pose(2.4, -0.2, radians(-100), 'stand', 0.0, f)
        dof(True, 1.25, 2.0)
        look((1.0, -2.1, height(1.6, -1.2) + 0.45), (1.9, -0.8, height(1.6, -1.2) + 0.1), lens=35, shake=0.02 if f - last < 10 else 0.0, f=f)
    elif i == 4:  # Triceratops herd crosses
        set_sun(30, 250, 0.8, 0.6, exp=-0.5)
        show_only(trikes=True)
        for n, T in enumerate(TRIKES):
            x = -6 + n * 6.5 + lf * 0.08 + [0, 1.5, -1, 2][n]; y = 17 + [0, 3.5, -2.5, 6][n]
            trike_walk(T, x, y, radians(-25), f / 6 + n, f)
        human_pose(-2.6, 6.2, radians(70), 'crouch', 0.5, f)
        look((6, -2, height(6, -2) + 1.6), (3, 17, height(3, 17) + 2.0), lens=26, shake=0.012, f=f)
    elif i == 5:  # the real danger is quieter: slow push into the dark tree line
        set_sun(16, 260, 0.7, 0.5, exp=0.0)
        show_only(human=False)
        z = lerp(-6.0, 0.0, ease(u))
        look((-30, z, height(-30, z) + 1.4), (-30, 18, height(-30, 18) + 3.0), lens=24)
    elif i == 6:  # T. rex emerges; jaw opens on "bite"
        set_sun(16, 250, 0.8, 0.5, exp=0.2)
        show_only(rex=True, human=False)
        steps = lf / 20.0
        y = lerp(19, 5.0, ease(clamp(lf / (ln * 0.65))))
        jaw = tw(f, Wd(6, 3) - 4, Wd(6, 3) + 4, 0, 0.55, eout) * (1 - tw(f, Wd(6, 8) + 6, Wd(6, 8) + 14, 0, 1))
        rex_pose(-29, y, radians(-110), steps * pi, jaw=jaw, headpitch=tw(lf, 0, ln * 0.7, -0.05, 0.25, ease), headyaw=sin(f / 15) * 0.08, lean=0.05)
        stomp = (lf % 20) < 6
        look((-36.5, -2.5, height(-36, -2) + 0.6), (-28.0, 6, 5.4), lens=19, shake=0.05 if stomp and lf < ln * 0.65 else 0.0, f=f)
    elif i == 7:  # night: live like the mammals (lines 7–8)
        set_sun(-8, 80, 0.0, 0.05, moon=1.6, exp=1.2)
        show_only(mams=True)
        for n, Mm in enumerate(MAMS):
            pop = tw(lf, 10 + n * 14, 22 + n * 14, -0.35, 0.0, eout)
            ang = [-0.3, 0.6, -1.2][n]
            Mm['root'].location = (BUR.x + [0.0, 0.32, -0.3][n] + 0.25 * tw(lf, 40 + n * 10, 80 + n * 10, 0, 1), BUR.y + [0.0, -0.2, 0.15][n], BUR.z + pop)
            Mm['root'].rotation_euler = (0, 0, ang + sin(f / 6 + n) * 0.25 + radians(-90))
        human_pose(BUR.x - 1.4, BUR.y + 2.0, radians(-70), 'crouch', 0.0, f)
        look((BUR.x + 1.5, BUR.y - 1.0, BUR.z + 0.3), (BUR.x - 0.1, BUR.y + 0.2, BUR.z + 0.2), lens=32)
        dof(True, 1.8, 3.5)
    elif i == 8:  # dusk sky: a 10 km rock is coming
        set_sun(-3, 300, 0.2, 0.3, moon=0.4, exp=0.8)
        show_only(mams=True, ast=True)
        human_pose(-1.2, 2.2, radians(70), 'lookup', 0, f)
        Mm = MAMS[0]; Mm['root'].location = (0.5, -0.6, height(0.5, -0.6)); Mm['root'].rotation_euler = (radians(-25), 0, radians(60))
        hide([MAMS[1]['root'], MAMS[2]['root']], True)
        p0 = Vector((-110, 300, 270)); p1 = Vector((70, 330, 105))
        AST.location = p0.lerp(p1, ease(u) * 0.8 + u * 0.2)
        d = (p1 - p0).normalized(); AST.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        AST.rotation_euler.rotate_axis('X', pi)
        ALIGHT.energy = 3e6 * u
        look((0, -2.6, height(0, -2.6) + 0.5), (-12, 300, 150), lens=20)
    else:         # the small survivors: dawn after, a mammal steps out
        set_sun(4, 120, 0.9, 0.9)
        show_only(mams=True, human=False)
        hide([MAMS[1]['root'], MAMS[2]['root']], True)
        Mm = MAMS[0]
        Mm['root'].location = (BUR.x + tw(lf, 10, 40, -0.1, 0.25, ease), BUR.y - tw(lf, 10, 40, 0.0, 0.3, ease), BUR.z + tw(lf, 4, 16, -0.35, 0.0, eout))
        Mm['root'].rotation_euler = (0, 0, radians(-90) + tw(lf, 30, 55, 0, 0.6, ease) + sin(f / 7) * 0.1)
        k = ease(u)
        look((BUR.x + 0.2, BUR.y - lerp(1.1, 3.2, k), BUR.z + lerp(0.22, 1.3, k)), (BUR.x + 0.1, BUR.y + lerp(0, 3, k), BUR.z + lerp(0.15, 0.7, k)), lens=lerp(32, 24, k))
        dof(True, lerp(1.1, 3.2, k), 4.0)

def handler(scene, *_):
    shot(scene.frame_current)
bpy.app.handlers.frame_change_pre.append(handler)

# ------------------------------------------------------------------ render settings
R = S.render
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'
S.cycles.samples = SAMPLES; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'
S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = 0.05
S.cycles.max_bounces = 4; S.cycles.diffuse_bounces = 2; S.cycles.glossy_bounces = 2; S.cycles.transmission_bounces = 2; S.cycles.transparent_max_bounces = 4
S.cycles.caustics_reflective = False; S.cycles.caustics_refractive = False
S.cycles.blur_glossy = 1.0
R.resolution_x = 1080; R.resolution_y = 1920; R.resolution_percentage = PCT
R.use_persistent_data = True
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Punchy'
R.fps = 30
R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGB'

if STILLS:
    od = f'{ROOT}/out/dino_stills'; os.makedirs(od, exist_ok=True)
    for fr in STILLS:
        S.frame_set(fr); shot(fr)
        R.filepath = f'{od}/{fr:04d}.png'
        bpy.ops.render.render(write_still=True)
else:
    od = f'{ROOT}/public/odd/v11/frames'; os.makedirs(od, exist_ok=True)
    a, b = (int(x) for x in RANGE.split(':')) if RANGE else (0, FR - 1)
    S.frame_start = a; S.frame_end = b
    R.filepath = f'{od}/'
    R.use_overwrite = False; R.use_placeholder = True
    bpy.ops.render.render(animation=True)
print('CUTS', CUTS, 'FR', FR)
