"""HD STUDIO intro — Blender/Cycles sahnalari.
Ishlatish: blender -b -P shots.py -- <shot> [frame|all] [res%]"""
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from mathutils import Vector

def anim_cam(cam, tgt, keys):
    """keys: [(frame, cam_loc, tgt_loc)]"""
    for f, cl, tl in keys:
        cam.location = cl; cam.keyframe_insert('location', frame=f)
        tgt.location = tl; tgt.keyframe_insert('location', frame=f)

# ---------- 1. Zulmatda prozhektor yonadi ----------
def shot_flood():
    sc = reset(120)
    floor()
    hz, hzd = haze(HAZE)
    main, _ = asset('flood_lights', keep=lambda n: 'standing_single' in n, loc=(0, 0, 0), rot=(0, 0, math.radians(20)), label='flood_main')
    for i, (x, y, r) in enumerate([(-3.2, 4.5, 160), (3.6, 5.5, 230)]):
        asset('flood_lights', keep=lambda n: 'standing_double_a' in n, loc=(x, y, 0), rot=(0, 0, math.radians(r)), label=f'flood_bg{i}')
    asset('worn_metal_rack', loc=(-2.4, 2.6, 0), rot=(0, 0, math.radians(20)))
    asset('old_military_crate', loc=(1.8, 1.6, 0), rot=(0, 0, math.radians(-25)))
    tgt = empty('tgt', (0, 0, 1.45))
    cam = camera(lens=50, fstop=1.8, target=tgt)
    anim_cam(cam, tgt, [(1, (1.6, -4.6, 0.45), (0.0, 0, 1.45)), (120, (0.9, -2.7, 0.75), (0.0, 0, 1.52))])
    # chiroq manbai: lampa oynasi + spot
    beam_t = empty('beam_t', (-4.5, -5.0, 0.2))
    sp = light('SPOT', (0, -0.05, 1.56), 0, TUNGSTEN, size=0.08, target=beam_t, spot=42, blend=0.35, name='flood_spot')
    glow = light('POINT', (0, -0.12, 1.56), 0, TUNGSTEN, size=0.05, name='flood_bulb')
    es = emissive('flood_lights_glass', TUNGSTEN, 0)
    rim = light('AREA', (0, 6, 3.5), 60, VIOLET, size=6, target=tgt, name='rim')
    light('AREA', (-5, -2, 4), 6, MOON, size=4, target=tgt, name='fill')
    # miltillash 22–44 kadr, so'ng to'liq yonadi
    for f in range(1, 121):
        if f < 22: v = 0.0
        elif f < 44: v = 1.0 if flicker(f * 0.7) > 0.45 else 0.04
        else: v = min(1.0, 0.7 + (f - 44) * 0.05)
        sp.data.energy = 900 * v; sp.data.keyframe_insert('energy', frame=f)
        glow.data.energy = 8 * v; glow.data.keyframe_insert('energy', frame=f)
        if es: socket_key(es, f, 25 * v)
    compositor(sc, glare=0.8, size=9)
    return sc


from mathutils import Matrix

def recenter(o):
    """Ob'ekt origin'ini geometriya markaziga ko'chiradi (aylantirish uchun)."""
    c = sum((Vector(v) for v in o.bound_box), Vector()) / 8
    o.data.transform(Matrix.Translation(-c))
    o.matrix_basis = o.matrix_basis @ Matrix.Translation(c)

def spin(o, axis, turns, f0, f1):
    recenter(o)
    o.rotation_mode = 'XYZ'
    idx = 'XYZ'.index(axis)
    r0 = list(o.rotation_euler); o.keyframe_insert('rotation_euler', index=idx, frame=f0)
    r = list(o.rotation_euler); r[idx] += turns * 2 * math.pi; o.rotation_euler = r
    o.keyframe_insert('rotation_euler', index=idx, frame=f1)
    for fc in o.animation_data.action.fcurves:
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'

def find(objs, part):
    return [o for o in objs if part in o.name and o.type == 'MESH']

def screen_plane(name, loc, size, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    p = bpy.context.active_object; p.name = name; p.scale = (size[0], size[1], 1)
    return p

# ---------- 2. Obyektiv makro: 8mm kino-kamera turreli ----------
def shot_lens():
    sc = reset(108)
    floor()
    crate, _ = asset('old_military_crate', keep=lambda n: True, loc=(0, 0.05, 0))
    bpy.context.view_layer.update()
    top = bbox([o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'Floor'])[1].z
    cam8, objs = asset('vintage_video_camera', loc=(0.0, 0.0, top), rot=(0, 0, math.radians(-12)))
    asset('Camera_01', loc=(0.32, 0.12, top), rot=(0, 0, math.radians(35)))
    tgt = empty('tgt', (-0.01, -0.07, top + 0.05))
    cam = camera(lens=85, fstop=4.0, target=tgt)
    anim_cam(cam, tgt, [(1, (-0.42, -0.42, top + 0.12), (-0.015, -0.06, top + 0.06)),
                        (108, (0.06, -0.58, top + 0.07), (0.0, -0.05, top + 0.05))])
    light('AREA', (-0.6, -0.3, top + 0.7), 14, TUNGSTEN, size=0.35, target=tgt, name='key')
    light('AREA', (0.5, 0.6, top + 0.35), 22, VIOLET, size=0.5, target=tgt, name='rim')
    # ko'zgu chizig'i: oynalar bo'ylab sirpanib o'tadi
    strip = light('AREA', (-0.8, -0.9, top + 0.25), 30, (1, 1, 1), size=0.02, target=tgt, name='glint')
    strip.data.shape = 'RECTANGLE'; strip.data.size = 0.015; strip.data.size_y = 0.8
    for f, x in ((1, -0.8), (108, 0.8)):
        strip.location.x = x; strip.keyframe_insert('location', frame=f)
    haze(0.004, size=(4, 4, 3), center=(0, 0, 1.5))
    compositor(sc, glare=1.0, size=7)
    return sc

# ---------- 3. 8mm proyektor ishlayapti ----------
def shot_projector():
    sc = reset(108)
    floor()
    desk, _ = asset('metal_office_desk', loc=(0, 0.2, 0))
    top = 0.788
    proj, objs = asset('filmstrip_projector_8mm', loc=(0.1, 0.0, top), rot=(0, 0, 0))
    bpy.context.view_layer.update()
    for part, t in (('spool_feed', -3.0), ('spool_takeup', -2.2)):
        for o in find(objs, part): spin(o, 'X', t, 1, 108)
    mn, mx = bbox(objs)
    lens = Vector(((mn.x + mx.x) / 2, mn.y + 0.02, mn.z + 0.085))
    far = empty('beam_far', (lens.x - 0.3, -7.0, lens.z + 0.35))
    beam = light('SPOT', lens, 0, (1.0, 0.92, 0.85), size=0.01, target=far, spot=9, blend=0.15, name='proj_beam')
    lamp = light('POINT', (lens.x, (mn.y + mx.y) / 2, lens.z + 0.03), 3, TUNGSTEN, size=0.02, name='proj_lamp')
    for f in range(1, 109):  # 18 kadr/s zatvor miltillashi
        v = 0.82 + 0.18 * (0.5 + 0.5 * math.sin(f * 2 * math.pi * 18 / 24)) * (0.7 + 0.3 * flicker(f))
        beam.data.energy = 140 * v; beam.data.keyframe_insert('energy', frame=f)
    asset('projector_screen', loc=(-0.6, -7.4, 0), rot=(0, 0, 0))
    asset('Megaphone_01', loc=(-0.55, 0.25, top), rot=(0, 0, math.radians(30)))
    c = (mn + mx) / 2
    tgt = empty('tgt', c)
    cam = camera(lens=35, fstop=2.2, target=tgt)
    anim_cam(cam, tgt, [(1, (c.x + 0.95, c.y + 0.55, top + 0.42), c + Vector((0, 0.0, 0.02))),
                        (108, (c.x + 0.85, c.y - 0.45, top + 0.22), c + Vector((-0.02, -0.3, 0.0)))])
    light('AREA', (c.x + 0.9, c.y - 0.6, top + 0.9), 18, TUNGSTEN, size=0.6, target=tgt, name='key')
    light('AREA', (-1.2, 1.5, 2.2), 45, VIOLET, size=1.5, target=tgt, name='rim')
    light('AREA', (1.5, -0.5, 1.8), 5, MOON, size=1.0, target=tgt, name='fill')
    haze(0.012, size=(6, 16, 4), center=(0, -3, 2))
    compositor(sc, glare=0.85, size=8)
    return sc

# ---------- 4. Ovoz va montaj stoli: tebranayotgan lampa ostida ----------
def shot_desk():
    sc = reset(108)
    floor()
    asset('metal_office_desk', loc=(0, 0, 0))
    top = 0.788
    tv, tvo = asset('television_02', loc=(-0.55, 0.15, top), rot=(0, 0, math.radians(14)))
    asset('vintage_radio_transceiver', loc=(0.5, 0.12, top), rot=(0, 0, math.radians(-18)))
    asset('portable_cassette_player', loc=(0.05, -0.22, top), rot=(0, 0, math.radians(-8)))
    asset('Megaphone_01', loc=(-0.05, 0.12, top), rot=(0, 0, math.radians(110)))
    asset('retro_multimeter', loc=(0.85, -0.18, top), rot=(0, 0, math.radians(-30)))
    asset('Camera_01', loc=(-0.25, -0.25, top), rot=(0, 0, math.radians(20)))
    bpy.context.view_layer.update()
    # TV ekrani: binafsha-ko'k shovqin
    mn, mx = bbox(tvo)
    scr = screen_plane('tv_screen', (0, 0, 0), (0.29, 0.22))
    scr.parent = tv; scr.matrix_parent_inverse = tv.matrix_world.inverted()
    scr.location = tv.matrix_world @ Vector((0.0, -0.17, 0.235)); scr.rotation_euler = (math.pi / 2, 0, math.radians(14))
    m = bpy.data.materials.new('static'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 260; nz.inputs['Detail'].default_value = 0
    em = nt.nodes.new('ShaderNodeEmission'); cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (0.02, 0.02, 0.05, 1); cr.color_ramp.elements[1].color = (0.62, 0.55, 1.0, 1)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(nz.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    em.inputs['Strength'].default_value = 0.7
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['UV'], nz.inputs['Vector']); nz.inputs['Scale'].default_value = 140
    nz.inputs['W'].default_value = 0; nz.inputs['W'].keyframe_insert('default_value', frame=1)
    nz.inputs['W'].default_value = 108 * 0.9; nz.inputs['W'].keyframe_insert('default_value', frame=108)
    for fc in m.node_tree.animation_data.action.fcurves:
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
    scr.data.materials.append(m)
    light('AREA', scr.location + Vector((0, -0.05, 0)), 1.5, (0.62, 0.55, 1.0), size=0.3, name='tv_spill').rotation_euler = (math.pi / 2, 0, 0)
    # tebranuvchi osma lampa
    pivot = empty('pivot', (0.1, 0.05, 2.6))
    lamp, lo = asset('caged_hanging_light', loc=(0, 0, -0.75), rot=(0, 0, math.radians(30)))
    lamp.parent = pivot
    bulb = light('POINT', (0, 0, -0.85), 28, TUNGSTEN, size=0.03, name='bulb'); bulb.parent = pivot
    for f in range(1, 109):
        pivot.rotation_euler = (math.radians(7 * math.sin(f / 24 * 2 * math.pi / 2.2)), math.radians(3 * math.cos(f / 24 * 2 * math.pi / 2.2)), 0)
        pivot.keyframe_insert('rotation_euler', frame=f)
    tgt = empty('tgt', (0, -0.1, top + 0.12))
    cam = camera(lens=35, fstop=2.0, target=tgt)
    anim_cam(cam, tgt, [(1, (-1.2, -1.25, top + 0.12), (-0.35, 0.0, top + 0.16)),
                        (108, (0.6, -1.35, top + 0.08), (0.3, 0.0, top + 0.14))])
    light('AREA', (0, 2.5, 2.2), 70, VIOLET, size=2.5, target=tgt, name='rim')
    haze(0.008, size=(8, 8, 4), center=(0, 0, 2))
    compositor(sc, glare=0.85, size=8)
    return sc

# ---------- 5. Prozhektor (searchlight) kameraga buriladi ----------
def shot_search():
    sc = reset(84)
    floor()
    asset('old_military_crate', loc=(0, 0, 0))
    bpy.context.view_layer.update()
    top = 0.30
    sl, so = asset('portable_searchlight', loc=(0, 0, top), rot=(0, 0, math.radians(75)), scale=1.6)
    for f, a in ((1, 75), (60, 4), (84, 0)):
        sl.rotation_euler = (0, 0, math.radians(a)); sl.keyframe_insert('rotation_euler', frame=f)
    bpy.context.view_layer.update()
    beam_t = empty('beam_t', (0, -6, top + 0.2)); beam_t.parent = sl; beam_t.matrix_parent_inverse = sl.matrix_world.inverted()
    sp = light('SPOT', (0, 0, 0), 500, (1.0, 0.94, 0.86), size=0.06, target=beam_t, spot=14, blend=0.2, name='search_beam')
    sp.parent = sl; sp.location = (0, -0.13, 0.09)
    es = emissive_mat('search_lens', (1.0, 0.95, 0.88), 25)
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=0.07, fill_type='NGON', location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
    disc = bpy.context.active_object; disc.parent = sl; disc.location = (0, -0.128, 0.09); disc.data.materials.append(es[0])
    tgt = empty('tgt', (0, 0, top + 0.2))
    cam = camera(lens=50, fstop=1.8, target=tgt)
    anim_cam(cam, tgt, [(1, (0.25, -2.6, 0.55), (0, 0, top + 0.18)), (84, (0.1, -1.9, 0.5), (0, 0, top + 0.16))])
    asset('flood_lights', keep=lambda n: 'standing_double_c' in n, loc=(-1.6, 2.2, 0), rot=(0, 0, math.radians(160)))
    asset('worn_metal_rack', loc=(1.7, 2.0, 0), rot=(0, 0, math.radians(-20)))
    light('AREA', (0, 4, 3), 70, VIOLET, size=4, target=tgt, name='rim')
    haze(0.012, size=(10, 12, 5), center=(0, 0, 2.5))
    compositor(sc, glare=0.75, size=9)
    return sc

# ---------- 6. Katta studiya: ekranga nur, sarlavha foni ----------
def shot_stage():
    sc = reset(216)
    floor()
    scr_root, scr_o = asset('projector_screen', loc=(0, 0, 0), scale=1.6)
    bpy.context.view_layer.update()
    smn, smx = bbox(scr_o)
    frame_m, frame_s = emissive_mat('projected', (1, 1, 1), 1.0)
    nt = frame_m.node_tree; emn = [n for n in nt.nodes if n.type == 'EMISSION'][0]
    it = nt.nodes.new('ShaderNodeTexImage')
    im = bpy.data.images.load(os.path.join(ROOT, 'projection', '0001.png')); im.source = 'SEQUENCE'
    it.image = im; it.image_user.frame_duration = 216; it.image_user.frame_start = 1; it.image_user.use_auto_refresh = True
    nt.links.new(it.outputs['Color'], emn.inputs['Color'])
    for f in range(1, 217, 2):
        socket_key(frame_s, f, 1.6 + 0.35 * flicker(f * 1.3))
    pw, ph = (smx.x - smn.x) * 0.78, (smx.z - smn.z) * 0.42
    pl = screen_plane('projected_frame', ((smn.x + smx.x) / 2, smn.y - 0.01, smn.z + (smx.z - smn.z) * 0.62), (pw, ph))
    pl.data.materials.append(frame_m)
    asset('metal_office_desk', loc=(1.45, -3.3, 0), rot=(0, 0, math.radians(-20)))
    proj, po = asset('filmstrip_projector_8mm', loc=(1.3, -3.2, 0.788), rot=(0, 0, math.atan2(-1.3, -3.2)), scale=1.4)
    bpy.context.view_layer.update()
    for part, t in (('spool_feed', -7), ('spool_takeup', -5)):
        for o in find(po, part): spin(o, 'X', t, 1, 216)
    lens = proj.matrix_world @ Vector((0, -0.32, 0.11))
    scr_t = empty('scr_t', (0, 0, 1.75))
    beam = light('SPOT', lens, 0, (1.0, 0.93, 0.86), size=0.01, target=scr_t, spot=7, blend=0.1, name='proj_beam')
    for f in range(1, 217):
        v = 0.85 + 0.15 * (0.5 + 0.5 * math.sin(f * 2 * math.pi * 18 / 24)) * (0.6 + 0.4 * flicker(f + 7))
        beam.data.energy = 2600 * v; beam.data.keyframe_insert('energy', frame=f)
    for i, (x, y, r, k) in enumerate([(-3.0, -1.0, 30, 'standing_double_a'), (3.4, 0.4, -40, 'standing_single'), (-4.6, 1.5, 15, 'standing_double_b')]):
        asset('flood_lights', keep=lambda n, k=k: k in n, loc=(x, y, 0), rot=(0, 0, math.radians(r)), label=f'fl{i}')
    asset('worn_metal_rack', loc=(-2.2, 1.2, 0), rot=(0, 0, math.radians(10)))
    asset('old_military_crate', loc=(1.6, -1.2, 0), rot=(0, 0, math.radians(30)))
    asset('old_military_crate', loc=(-1.4, -2.4, 0), rot=(0, 0, math.radians(-20)), label='crate2')
    tgt = empty('tgt', (0, 0, 1.5))
    cam = camera(lens=32, fstop=2.8, target=tgt)
    anim_cam(cam, tgt, [(1, (-0.6, -9.5, 0.6), (0, 0, 1.55)), (100, (-0.35, -7.2, 0.95), (0, 0, 1.75)), (216, (-0.1, -5.0, 1.62), (0, 0, 1.82))])
    light('AREA', (0, 4, 4), 140, VIOLET, size=6, target=tgt, name='rim')
    light('AREA', (-5, -6, 3), 4, MOON, size=4, target=tgt, name='fill')
    haze(0.016, size=(16, 20, 6), center=(0, -3, 3))
    compositor(sc, glare=0.8, size=9)
    return sc

HAZE = float(os.environ.get('HAZE', '0.006'))
SHOTS = {'flood': shot_flood, 'lens': shot_lens, 'projector': shot_projector, 'desk': shot_desk, 'search': shot_search, 'stage': shot_stage}

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['flood']
    name = argv[0]; which = argv[1] if len(argv) > 1 else '60'; pct = int(argv[2]) if len(argv) > 2 else 100
    sc = SHOTS[name]()
    sc.render.resolution_percentage = pct
    if os.environ.get('SAMPLES'): sc.cycles.samples = int(os.environ['SAMPLES'])
    out = os.path.join(ROOT, 'render', name); os.makedirs(out, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blend', name + '.blend')) if os.path.isdir(os.path.join(ROOT, 'blend')) else None
    if which == 'all':
        sc.render.use_overwrite = False; sc.render.use_placeholder = True
        sc.render.filepath = os.path.join(out, '####')
        bpy.ops.render.render(animation=True)
    else:
        for f in which.split(','):
            sc.frame_set(int(f)); sc.render.filepath = os.path.join(ROOT, 'test', f'{name}_{f}.png')
            bpy.ops.render.render(write_still=True)
